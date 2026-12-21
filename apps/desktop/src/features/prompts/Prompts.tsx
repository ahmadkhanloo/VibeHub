import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CodeXml, Copy, FileText, Plus, ZoomIn } from 'lucide-react';
import { Button, Card, ErrorNotice, Input, Modal, PageHeader, Spinner } from '@/components/ui';
import { contentLanguage, contentText } from '@/lib/content-language';
import { ipc, type PersonalPrompt, type PromptChange, type PromptDraft } from '@/services/ipc';
import catalog from '../../../../../content/prompts/index.json';
import './prompts.css';

const bodies = import.meta.glob<string>('../../../../../content/prompts/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const previews = import.meta.glob<string>('../../../../../content/prompts/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

type BuiltIn = typeof catalog[number] & { preview?: string };

function previewOf(prompt: BuiltIn) {
  return prompt.preview ? previews['../../../../../content/prompts/' + prompt.preview] : undefined;
}
type Dialog =
  | { kind: 'view'; prompt: BuiltIn }
  | { kind: 'preview'; source: string }
  | { kind: 'edit'; mode: 'create' | 'update'; draft: PromptDraft }
  | { kind: 'delete'; prompt: PersonalPrompt };

function bodyOf(prompt: BuiltIn) {
  const body = bodies['../../../../../content/prompts/' + prompt.body];
  if (body === undefined) throw new Error('Missing bundled prompt: ' + prompt.id);
  return body;
}

export function PromptsPage() {
  const { t, i18n } = useTranslation(['prompts', 'common']);
  const language = contentLanguage(i18n.resolvedLanguage);
  const [personal, setPersonal] = useState<PersonalPrompt[]>();
  const [loadError, setLoadError] = useState<unknown>();
  const [dialog, setDialog] = useState<Dialog>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoadError(undefined);
    try { setPersonal(await ipc.personalPrompts()); }
    catch (reason) { setLoadError(reason); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const open = (next: Dialog) => {
    setNotice('');
    setError(undefined);
    setDialog(next);
  };

  const newPrompt = (title = '', description = '', body = '') => {
    open({ kind: 'edit', mode: 'create', draft: { id: crypto.randomUUID(), title, description, body } });
  };

  const copy = async (body: string) => {
    try {
      await navigator.clipboard.writeText(body);
      setNotice(t('copied'));
    } catch {
      setNotice(t('copyError'));
    }
  };

  const change = async (request: PromptChange) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      setPersonal(await ipc.changePersonalPrompt(request));
      setDialog(undefined);
      setNotice(t(request.type === 'delete' ? 'deleted' : 'saved'));
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  };

  const draft = dialog?.kind === 'edit' ? dialog.draft : undefined;
  const edit = (field: 'title' | 'description' | 'body', value: string) => {
    setDialog(previous => previous?.kind === 'edit'
      ? { ...previous, draft: { ...previous.draft, [field]: value } }
      : previous);
  };
  const status = <p role="status" className="vh-prompt-status text-sm">{notice}</p>;

  return <div className="vh-prompt-notebook space-y-6">
    <PageHeader title={t('title')} actions={
      <Button variant="primary" disabled={!personal} onClick={() => newPrompt()}>
        <Plus size={16} aria-hidden="true" />{t('newPrompt')}
      </Button>
    } />
    {!dialog && notice && status}

    <section className="space-y-3" aria-labelledby="built-in-prompts">
      <h2 id="built-in-prompts" className="font-semibold">{t('builtIn')}</h2>
      <div className="vh-prompt-grid">
        {catalog.map(prompt => {
          const preview = previewOf(prompt);
          return <Card key={prompt.id} className="vh-prompt-card">
            <div className="vh-prompt-card-heading">
              <span className="vh-prompt-icon"><CodeXml size={19} aria-hidden="true" /></span>
              <h3>{contentText(prompt.title, language)}</h3>
            </div>
            <div className="vh-prompt-summary">
              <p className="text-muted text-sm">{contentText(prompt.summary, language)}</p>
              {preview && <button type="button" className="vh-prompt-thumbnail" aria-label={t('enlargeSample')}
                title={t('enlargeSample')} onClick={() => open({ kind: 'preview', source: preview })}>
                <img src={preview} alt="" width={1440} height={810} />
                <span><ZoomIn size={15} aria-hidden="true" /></span>
              </button>}
            </div>
            <dl className="vh-prompt-io text-sm">
              <div><dt>{t('input')}</dt><dd>{contentText(prompt.input, language)}</dd></div>
              <div><dt>{t('output')}</dt><dd>{contentText(prompt.output, language)}</dd></div>
            </dl>
            <div className="vh-prompt-actions">
              <Button size="sm" variant="primary" onClick={() => open({ kind: 'view', prompt })}>{t('openPrompt')}</Button>
              <Button size="sm" onClick={() => void copy(bodyOf(prompt))}><Copy size={15} aria-hidden="true" />{t('copyPrompt')}</Button>
            </div>
          </Card>;
        })}
      </div>
    </section>

    <section className="space-y-3" aria-labelledby="personal-prompts">
      <h2 id="personal-prompts" className="font-semibold">{t('personal')}</h2>
      {loadError != null ? <ErrorNotice error={loadError} onRetry={() => void load()} />
        : !personal ? <Spinner />
        : !personal.length ? <Card className="text-sm text-muted">{t('emptyPersonal')}</Card>
        : <div className="vh-prompt-grid">
          {personal.map(prompt => <Card key={prompt.id} className="vh-prompt-card">
            <div className="vh-prompt-card-heading">
              <span className="vh-prompt-icon"><FileText size={18} aria-hidden="true" /></span>
              <h3><bdi>{prompt.title}</bdi></h3>
            </div>
            {prompt.description && <p className="text-muted text-sm"><bdi>{prompt.description}</bdi></p>}
            <div className="vh-prompt-actions">
              <Button size="sm" onClick={() => open({ kind: 'edit', mode: 'update', draft: prompt })}>{t('common:edit')}</Button>
              <Button size="sm" onClick={() => void copy(prompt.body)}><Copy size={15} aria-hidden="true" />{t('copyPrompt')}</Button>
              <Button size="sm" variant="ghost" onClick={() => open({ kind: 'delete', prompt })}>{t('common:delete')}</Button>
            </div>
          </Card>)}
        </div>}
    </section>

    {dialog?.kind === 'view' && <Modal open title={contentText(dialog.prompt.title, language)} onClose={() => setDialog(undefined)}
      footer={<>
        <Button disabled={!personal} onClick={() => newPrompt(contentText(dialog.prompt.title, language), contentText(dialog.prompt.summary, language), bodyOf(dialog.prompt))}>{t('savePersonalCopy')}</Button>
        <Button variant="primary" onClick={() => void copy(bodyOf(dialog.prompt))}>{t('copyPrompt')}</Button>
      </>}>
      {notice && status}
      <pre className="vh-prompt-body" dir="ltr" tabIndex={0}>{bodyOf(dialog.prompt)}</pre>
    </Modal>}

    {dialog?.kind === 'preview' && <Modal open title={t('sampleOutput')} onClose={() => setDialog(undefined)}>
      <img className="vh-prompt-preview-image" src={dialog.source} alt={t('sampleOutput')} width={1440} height={810} />
    </Modal>}

    {dialog?.kind === 'edit' && draft && <Modal open busy={busy} title={t(dialog.mode === 'create' ? 'newPrompt' : 'editPrompt')}
      onClose={() => setDialog(undefined)}
      footer={<>
        <Button disabled={busy} onClick={() => setDialog(undefined)}>{t('common:cancel')}</Button>
        <Button variant="primary" loading={busy} disabled={!draft.title.trim() || !draft.body.trim()}
          form="prompt-editor" type="submit">{t('common:save')}</Button>
      </>}>
      <form id="prompt-editor" className="space-y-3" onSubmit={event => {
        event.preventDefault();
        if (!draft.title.trim() || !draft.body.trim()) return;
        void change({ type: dialog.mode, prompt: { id: draft.id, title: draft.title.trim(), description: draft.description.trim(), body: draft.body } });
      }}>
        <label className="vh-prompt-field">{t('name')}
          <Input data-autofocus required disabled={busy} maxLength={120} value={draft.title} onChange={event => edit('title', event.target.value)} />
        </label>
        <label className="vh-prompt-field">{t('description')}
          <Input disabled={busy} maxLength={320} value={draft.description} onChange={event => edit('description', event.target.value)} />
        </label>
        <div className="vh-prompt-field">
          <label htmlFor="prompt-editor-body">{t('body')}</label>
          <textarea id="prompt-editor-body" className="vh-input vh-prompt-editor" dir="auto" required disabled={busy} maxLength={100000} rows={10}
            value={draft.body} onChange={event => edit('body', event.target.value)} />
        </div>
        {error != null && <ErrorNotice error={error} />}
      </form>
    </Modal>}

    {dialog?.kind === 'delete' && <Modal open compact busy={busy} title={t('deletePrompt')} onClose={() => setDialog(undefined)}
      footer={<>
        <Button data-autofocus disabled={busy} onClick={() => setDialog(undefined)}>{t('common:cancel')}</Button>
        <Button variant="danger" loading={busy} onClick={() => void change({ type: 'delete', id: dialog.prompt.id })}>{t('common:delete')}</Button>
      </>}>
      <p>{t('deleteQuestion', { title: dialog.prompt.title })}</p>
      {error != null && <ErrorNotice error={error} />}
    </Modal>}
  </div>;
}
