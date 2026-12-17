import { Disclosure } from '@/components/Disclosure';
import { Tooltip } from '@/components/Tooltip';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { contentLanguage, contentText } from '@/lib/content-language';
import { textDirection } from '@/lib/text-direction';
import { Link, useSearchParams } from 'react-router-dom';
import { Copy, ExternalLink, Eye, EyeOff, Plus, Save, Trash2, Zap } from 'lucide-react';
import { Badge, Button, Card, CopyButton, ErrorNotice, Input, Modal, PageHeader } from '@/components/ui';
import { useCatalog, providers as bundledProviders } from '@/lib/catalog';
import { ProviderLogo } from '@/components/ProviderLogo';
import { ipc, type ApiTestReport, type ModelList, type ProviderConnection, type ProviderInstallTarget } from '@/services/ipc';
import { openUrl } from '@tauri-apps/plugin-opener';
import type { ProviderManifest } from '@core';

type Preset = Pick<ProviderConnection, 'providerId' | 'baseUrl' | 'modelId'> & { name: string; requiresKey: boolean };
const WORKERS_AI = 'cloudflare-workers-ai';
const catalogId = (id: string) => id === 'nvidia' ? 'nvidia-build' : id === 'custom' ? 'custom-openai-compatible' : id;
const origin = (value: string) => { try { return new URL(value).origin; } catch { return null; } };

// Single source of truth: the provider catalog (content/providers/*.json). This table only adds
// the default model ID and the display order, plus the manifest-less `custom` preset.
// OpenAI and Anthropic are deliberately not first-class presets: they surface only as
// ready-made fills of the `custom` endpoint (and Anthropic stays a Claude-native preset).
const PRESET_ORDER = ['openrouter', 'radeon-cloud', 'nvidia', 'google', WORKERS_AI, 'ollama', 'groq', 'cerebras'];
const DEFAULT_MODELS: Record<string, string> = {
  google: 'gemini-2.5-flash',
  openrouter: 'openai/gpt-oss-20b:free',
  nvidia: 'meta/llama-3.3-70b-instruct',
  'radeon-cloud': 'DeepSeek-V4-Flash',
  [WORKERS_AI]: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  groq: 'openai/gpt-oss-20b',
};
const CUSTOM_PRESET: Preset = { providerId: 'custom', name: 'OpenAI-compatible', baseUrl: 'https://', modelId: '', requiresKey: true };
const PRESETS: Preset[] = PRESET_ORDER.flatMap((providerId) => {
  const manifest = bundledProviders.find((p) => p.id === catalogId(providerId));
  if (!manifest) { console.error(`Provider manifest missing for ${catalogId(providerId)}`); return []; }
  return [{ providerId, name: manifest.name, baseUrl: manifest.endpoint?.baseUrl ?? manifest.officialUrl, modelId: DEFAULT_MODELS[providerId] ?? '', requiresKey: manifest.requiresApiKey !== false }];
}).concat([CUSTOM_PRESET]);

const makeConnection = (preset: Preset): ProviderConnection => ({ id: `connection-${crypto.randomUUID()}`, providerId: preset.providerId, name: preset.name, baseUrl: preset.baseUrl, modelId: preset.modelId, hasKey: false });

const costProviders = ['openrouter', 'radeon-cloud', 'nvidia-build'];
const priority = (id: string) => {
  const index = PRESET_ORDER.findIndex(providerId => catalogId(providerId) === id);
  return index < 0 ? PRESET_ORDER.length : index;
};

// Claude connections keep the native Anthropic endpoint (its protocol is what
// Claude Code speaks) alongside the generic presets; the retired providers stay
// retired for Claude too. Anthropic never returns to the general API notebook.
const ANTHROPIC_ONLY: Preset[] = bundledProviders
  .filter(manifest => manifest.id === 'anthropic')
  .map(manifest => ({ providerId: 'anthropic', name: manifest.name, baseUrl: 'https://api.anthropic.com', modelId: '', requiresKey: manifest.requiresApiKey !== false }));
const CLAUDE_PRESETS = PRESETS
  .filter(preset => ['openrouter', 'radeon-cloud', 'custom'].includes(preset.providerId))
  .concat(ANTHROPIC_ONLY);

export const newClaudeConnection = () => makeConnection(CLAUDE_PRESETS[0]!);

type ProviderRow = { id: string; name: string; provider?: ProviderManifest; connections: ProviderConnection[] };

function ModelLookup({ load, onSelect, initial, field }: {
  load: () => Promise<ModelList | undefined>;
  onSelect?: (model: string) => void;
  initial?: ModelList;
  field?: ReactNode;
}) {
  const { t, i18n } = useTranslation(['models', 'common']);
  const [result, setResult] = useState<ModelList | undefined>(initial);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [cost, setCost] = useState('all');
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [query, cost, result]);
  const status = (free: boolean | null) => free === true ? 'free' : free === false ? 'paid' : 'unknown';
  const visible = result?.models.filter(model =>
    (cost === 'all' || status(model.free) === cost) &&
    model.id.toLowerCase().includes(query.trim().toLowerCase())) ?? [];

  const refresh = async () => {
    setError(null);
    setBusy(true);
    try {
      const next = await load();
      if (next) setResult(next);
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  };

  return <div className="min-w-0 space-y-3">
    <div className={field ? 'model-editor-lookup' : undefined}>
      {field}
      <Button size={field ? undefined : 'sm'} variant={field ? 'ghost' : undefined} loading={busy} onClick={() => void refresh()}>
        {t(result ? 'models:refreshModels' : 'models:listModels')}
      </Button>
    </div>
    {error != null && <ErrorNotice error={error} onRetry={() => void refresh()} />}
    {result && <div className="space-y-3 text-sm">
      <p className="text-muted">{t('models:modelsChecked')} <bdi>{new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(result.checkedAt))}</bdi></p>
      {result.models.length === 0 ? <p role="status">{t('models:noModels')}</p> : <>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block min-w-0 space-y-1">
            <span>{t('models:searchModels')}</span>
            <Input type="search" dir="ltr" value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <label className="block min-w-0 space-y-1">
            <span>{t('models:filterModelCost')}</span>
            <select className="vh-input w-full" value={cost} onChange={event => setCost(event.target.value)}>
              {(['all', 'free', 'paid', 'unknown'] as const).map(value =>
                <option key={value} value={value}>{t(`models:modelCosts.${value}`)}</option>)}
            </select>
          </label>
        </div>
        <p role="status" className="text-muted">{t('models:modelCount', { shown: visible.length, total: result.models.length })}</p>
        {visible.length ? <ul className="max-h-64 space-y-1 overflow-auto">
          {visible.slice(page * 25, page * 25 + 25).map(model => <li key={model.id} className="flex flex-wrap items-center gap-2">
            <code dir="ltr" className="min-w-0 break-all">{model.id}</code>
            <Badge tone="muted">{t(`models:modelCosts.${status(model.free)}`)}</Badge>
            {onSelect
              ? <Button size="sm" variant="ghost" aria-label={t('models:chooseNamedModel', { model: model.id })} onClick={() => onSelect(model.id)}>{t('models:chooseModel')}</Button>
              : <CopyButton text={model.id} label={t('common:copy')} />}
          </li>)}
        </ul> : <p>{t('models:noMatchingModels')}</p>}
        {visible.length > 25 && <div className="flex gap-2"><Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>{t("models:previous")}</Button><span>{page + 1} / {Math.ceil(visible.length / 25)}</span><Button size="sm" disabled={(page + 1) * 25 >= visible.length} onClick={() => setPage(page + 1)}>{t("models:next")}</Button></div>}
      </>}
    </div>}
  </div>;
}

export function ConnectionEditor({ connection, existing, otherNames = [], onClose, onSaved, forClaude = false }: { connection: ProviderConnection; existing: boolean; otherNames?: string[]; forClaude?: boolean; onClose: () => void; onSaved: (saved: ProviderConnection[], lookupChanged: boolean) => void }) {
  const { t } = useTranslation(['models', 'connectionsUx', 'common']);
  const id = useId();
  const [draft, setDraft] = useState({ ...connection });
  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [lookupRevision, setLookupRevision] = useState(0);
  const [previewReport, setPreviewReport] = useState<ApiTestReport | null>(null);
  const [confirmPreview, setConfirmPreview] = useState(false);
  const consentButton = useRef<HTMLButtonElement>(null);
  const testButton = useRef<HTMLButtonElement>(null);
  const restoreTestFocus = useRef(false);
  useEffect(() => {
    if (confirmPreview) consentButton.current?.focus();
    else if (restoreTestFocus.current) {
      restoreTestFocus.current = false;
      testButton.current?.focus();
    }
  }, [confirmPreview]);
  const resetLookup = () => { setPreviewReport(null); setLookupRevision(revision => revision + 1); };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const presets = forClaude ? CLAUDE_PRESETS : PRESETS;
  const preset = presets.find((p) => p.providerId === draft.providerId);
  const { providers } = useCatalog();
  const keyUrl = providers.find(provider => provider.id === catalogId(draft.providerId))?.keyUrl;
  const changeUrl = (baseUrl: string) => {
    resetLookup();
    const changed = origin(draft.baseUrl) !== origin(baseUrl);
    if (changed) {
      setKey('');
      setShowKey(false);
    }
    setDraft(current => ({ ...current, baseUrl, hasKey: changed ? false : current.hasKey }));
  };
  const needsWorkersAccountId = draft.providerId === WORKERS_AI && draft.baseUrl.includes('/accounts/ACCOUNT_ID/');
  // The saved vault key still applies while the provider and its host are untouched,
  // so previews and tests can reuse it instead of demanding the key again.
  const hostChanged = draft.providerId !== connection.providerId || origin(draft.baseUrl) !== origin(connection.baseUrl);
  const usingSavedKey = existing && !!connection.hasKey && !hostChanged && !key.trim();
  const duplicateName = draft.name.trim() !== '' && otherNames.includes(draft.name.trim());
  const urlError = () => {
    if (needsWorkersAccountId) return t('models:workersAccountId');
    try {
      const url = new URL(draft.baseUrl.trim());
      const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password || url.search || url.hash) throw new Error();
    } catch {
      return t('connectionsUx:urlInvalid');
    }
  };
  const validate = (validation: Record<string, string>) => {
    setErrors(validation);
    const [first] = Object.keys(validation);
    if (first) requestAnimationFrame(() => document.getElementById(`${id}-${first}`)?.focus());
    return !first;
  };
  const preview = async () => {
    const validation: Record<string, string> = {};
    const url = urlError();
    if (url) validation.url = url;
    if (!usingSavedKey && draft.providerId !== 'custom' && preset?.requiresKey !== false && !key.trim()) validation.key = t('models:previewKeyRequired');
    if (!validate(validation)) return;
    return ipc.providerConnectionPreviewModels(draft.providerId, draft.baseUrl.trim(), key.trim() || undefined);
  };
  const save = async () => {
    if (saving.current) return;
    const validation: Record<string, string> = {};
    if (!draft.name.trim()) validation.name = t('connectionsUx:required');
    if ((forClaude && !draft.modelId.trim()) || /[\u0000-\u001f\u007f]/.test(draft.modelId)) validation.model = t('connectionsUx:modelInvalid');
    const url = urlError();
    if (url) validation.url = url;
    if (!forClaude && !usingSavedKey && preset?.requiresKey !== false && !key.trim()) validation.key = t('models:keyRequired');
    if (!validate(validation)) return;
    saving.current = true; setBusy(true); setError(null);
    try {
      const saved = await ipc.providerConnectionSave({ ...draft, name: draft.name.trim(), baseUrl: draft.baseUrl.trim(), modelId: draft.modelId.trim(), hasKey: preset?.requiresKey === false ? false : draft.hasKey || !!key.trim() }, preset?.requiresKey === false ? undefined : key.trim() || undefined);
      const lookupChanged = draft.providerId !== connection.providerId ||
        draft.baseUrl.trim() !== connection.baseUrl || !!key.trim();
      setKey(''); onSaved(saved, lookupChanged); onClose();
    } catch (cause) { setError(cause); } finally { setBusy(false); saving.current = false; }
  };
  const close = () => { setKey(''); onClose(); };
  const errorProps = (field: string) => ({ 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined });
  const fieldError = (field: string) => errors[field] && <span role="alert" className="block text-sm text-danger" id={`${id}-${field}-error`}>{errors[field]}</span>;
  const modelField = <div className="min-w-0 space-y-2 text-sm">
    <label className="block font-medium" htmlFor={`${id}-model`}>{t(forClaude ? 'models:modelId' : 'models:optionalModelId')}</label>
    <Input id={`${id}-model`} dir="ltr" className="ltr-tech" value={draft.modelId} maxLength={256}
      onChange={event => { setPreviewReport(null); setDraft({ ...draft, modelId: event.target.value }); }} {...errorProps('model')} />
    {fieldError('model')}
  </div>;
  const test = async () => {
    const validation: Record<string, string> = {};
    const url = urlError();
    if (url) validation.url = url;
    if (!draft.modelId.trim()) validation.model = t('connectionsUx:modelInvalid');
    if (!usingSavedKey && draft.providerId !== 'custom' && preset?.requiresKey !== false && !key.trim()) validation.key = t('models:previewKeyRequired');
    if (!validate(validation)) return;
    setBusy(true);
    setError(null);
    try {
      setPreviewReport(usingSavedKey
        ? await ipc.providerConnectionTest(connection.id)
        : await ipc.providerConnectionPreviewTest({ ...draft, baseUrl: draft.baseUrl.trim(), modelId: draft.modelId.trim() }, key.trim() || undefined));
      setConfirmPreview(false);
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  };

  return <Modal open title={t(existing ? 'models:editConnection' : 'models:newConnection')} onClose={close} busy={busy} footer={
    <div className="model-editor-footer">
      {!forClaude && (confirmPreview ? <div className="model-editor-confirm">
        <p role="status">{t('models:testConsent')}</p>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmPreview(false)}>{t('common:cancel')}</Button>
        <Button ref={consentButton} size="sm" variant="primary" loading={busy} onClick={() => void test()}>{t('common:confirm')}</Button>
      </div> : <Button ref={testButton} variant="ghost" disabled={!draft.modelId.trim() || busy}
        title={!draft.modelId.trim() ? t('models:testNeedsModel') : undefined}
        onClick={() => { restoreTestFocus.current = true; setConfirmPreview(true); }}><Zap size={16} aria-hidden="true" />{t('models:testConnection')}</Button>)}
      {!confirmPreview && <div className="model-editor-save">
        <Button variant="ghost" disabled={busy} onClick={close}>{t('common:cancel')}</Button>
        <Button type="submit" form={`${id}-form`} variant="primary" loading={busy}><Save size={16} aria-hidden="true" />{t('models:saveConnection')}</Button>
      </div>}
    </div>}>
    <form id={`${id}-form`} onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate className="model-editor-form">
      <fieldset disabled={busy} className="model-editor-fields">
        <label className="block space-y-2 text-sm"><span className="block font-medium">{t('models:provider')}</span><select className="h-10 w-full rounded-lg border border-border bg-surface px-3" value={draft.providerId} onChange={(e) => { const selected = presets.find((p) => p.providerId === e.target.value)!; resetLookup(); setKey(''); setDraft({ ...draft, providerId: selected.providerId, baseUrl: selected.baseUrl, modelId: forClaude ? selected.modelId : '', name: forClaude && selected.providerId === 'custom' ? '' : selected.name, hasKey: false }); }}>{presets.map((p) => <option key={p.providerId} value={p.providerId}>{forClaude && p.providerId === 'custom' ? t('models:claudeCustomEndpoint') : p.name}{costProviders.includes(catalogId(p.providerId)) ? ` — ${t(`models:providerCost.${catalogId(p.providerId)}`)}` : ''}</option>)}{forClaude && <option disabled value="nvidia">NVIDIA NIM</option>}</select></label>
        {forClaude && <p className="text-sm text-muted sm:col-span-2">{t('models:nvidiaClaudeUnavailable')} <Link className="vh-link" to="/connections/api?provider=nvidia-build">NVIDIA NIM</Link></p>}
        <label className="block space-y-2 text-sm" htmlFor={`${id}-name`}><span className="block font-medium">{t('models:connectionName')}</span><Input id={`${id}-name`} data-autofocus value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} {...errorProps('name')} />{fieldError('name')}{duplicateName && <p role="status" className="text-sm text-warning">{t('models:duplicateNameWarning')}</p>}</label>
        <div className="model-editor-wide space-y-2 text-sm">
          <div className="model-editor-label">
            <label className="font-medium" htmlFor={`${id}-url`}>{t('models:baseUrl')}</label>
            {draft.providerId === 'custom' && <div className="model-editor-presets" aria-label={t('models:customPresetsHint')} role="group">
              <Button size="sm" variant="ghost" type="button" onClick={() => changeUrl('https://api.anthropic.com')}>Anthropic</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => changeUrl('https://api.openai.com/v1')}>OpenAI</Button>
            </div>}
          </div>
          <Input id={`${id}-url`} dir="ltr" className="ltr-tech" value={draft.baseUrl} onChange={event => changeUrl(event.target.value)} {...errorProps('url')} />
          {fieldError('url')}
          {needsWorkersAccountId && !errors.url && <p className="text-muted">{t('models:workersAccountId')}</p>}
        </div>
        {preset?.requiresKey !== false && <div className="model-editor-wide space-y-2 text-sm">
          <div className="model-editor-label">
            <label className="font-medium" htmlFor={`${id}-key`}>{t(existing ? 'models:replaceApiKey' : 'models:apiKey')}</label>
            {keyUrl && <a className="model-editor-key-link" href={keyUrl} target="_blank" rel="noreferrer" onClick={event => {
              event.preventDefault();
              void openUrl(keyUrl).catch(setError);
            }}>{t('models:openKeyPortal')}<ExternalLink size={13} aria-hidden="true" /></a>}
          </div>
          <div className="model-editor-secret" dir="ltr">
            <Input id={`${id}-key`} type={showKey ? 'text' : 'password'} dir="ltr" className="ltr-tech" autoComplete="new-password" value={key}
              onChange={event => { resetLookup(); setKey(event.target.value); }} {...errorProps('key')}
              placeholder={existing && draft.hasKey ? t('models:leaveBlankToKeep') : ''} />
            <Button size="sm" variant="ghost" type="button" aria-label={t(showKey ? 'models:hideKey' : 'models:showKey')}
              aria-pressed={showKey} onClick={() => setShowKey(value => !value)}>{showKey ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</Button>
          </div>
          {fieldError('key')}
          {usingSavedKey && <p role="status" className="text-muted">{t('models:savedKeyInUse')}</p>}
        </div>}
        <div className="model-editor-wide space-y-2">
          {!forClaude && draft.providerId !== WORKERS_AI ? <ModelLookup key={lookupRevision} field={modelField}
            load={usingSavedKey ? () => ipc.providerConnectionModels(connection.id) : preview}
            onSelect={modelId => { setPreviewReport(null); setDraft(current => ({ ...current, modelId })); }} /> : modelField}
        </div>
      </fieldset>
      {previewReport && <ConnectionReport report={previewReport} />}
      <details className="model-editor-storage text-sm text-muted">
        <summary className="cursor-pointer">{t('models:keyStorageDetails')}</summary>
        <p className="mt-2 leading-6">{t(preset?.requiresKey === false ? 'connectionsUx:noKeyNeeded' : 'models:apiKeyStoredVault')}</p>
        {existing && draft.hasKey && <p className="mt-2 leading-6">{t('models:keyScopeChange')}</p>}
      </details>
      {error != null && <ErrorNotice error={error} />}
    </form>
  </Modal>;
}

function ConnectionReport({ report }: { report: ApiTestReport }) {
  const { t } = useTranslation(['models', 'connectionsUx']);
  return <div className="space-y-2 rounded-lg border border-border bg-surface-alt p-4 text-sm" role="status">
    {(['dnsResolved', 'httpResponse', 'authValidated', 'modelResponded'] as const).map((level) => <div key={level} className="flex items-center gap-2"><span aria-hidden="true">{report[level] ? '✓' : '—'}</span><span>{t(`models:testLevels.${level}`)}: {t(level === 'authValidated' && report.authRequired === false ? 'models:authNotRequired' : report[level] ? 'connectionsUx:confirmed' : 'connectionsUx:notConfirmed')}</span></div>)}
    {!report.httpResponse && <p className="leading-6 text-muted">{t('models:proxyTroubleshooting')} <Link className="text-primary underline" to="/connections/proxy">{t('models:openProxySettings')}</Link></p>}
    {report.httpStatus && <p className="ltr-tech text-muted">HTTP {report.httpStatus}</p>}{report.redactedError && <ErrorNotice error={report.redactedError} role="status" />}<p className="leading-6 text-muted">{t('models:redacted')}</p>
  </div>;
}

// Writes a saved connection into a coding app's own config file (OpenCode, Codex),
// so the app keeps working without VibeHub running.
function InstallOnAppModal({ connection, onClose }: { connection: ProviderConnection; onClose: () => void }) {
  const { t } = useTranslation(['models', 'common']);
  const [targets, setTargets] = useState<ProviderInstallTarget[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const load = async () => {
    setError(null);
    try { setTargets((await ipc.providerConnectionInstalls(connection.id)).targets); }
    catch (cause) { setError(cause); }
  };
  useEffect(() => { void load(); }, []);
  const run = async (appId: string, action: () => Promise<{ targets: ProviderInstallTarget[] }>, done: string) => {
    if (busyId) return;
    setBusyId(appId); setError(null); setMessage('');
    try { setTargets((await action()).targets); setMessage(done); }
    catch (cause) { setError(cause); }
    finally { setBusyId(null); }
  };
  const raw = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  const errorKey = raw.startsWith('providerInstall:') ? raw.slice('providerInstall:'.length) : null;
  return <Modal open title={t('models:installOnApp')} onClose={onClose} busy={busyId != null}>
    <p className="text-sm leading-7">{t('models:installOnAppHint')}</p>
    {!connection.hasKey && <p className="text-sm text-warning">{t('models:installNeedsKey')}</p>}
    {error != null && <ErrorNotice error={error} message={errorKey ? t(`models:providerInstall.${errorKey}`, { defaultValue: t('models:installFailed') }) : undefined} />}
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {targets == null ? <p role="status">{t('common:loading')}</p> : <ul className="space-y-3">
      {targets.map(target => <li key={target.appId} className="space-y-2 rounded-lg border border-border p-3">
        <div className="flex flex-wrap items-center gap-2">
          <strong>{target.appName}</strong>
          <Badge tone={target.installed ? 'success' : 'muted'}>{t(target.installed ? 'models:installed' : 'models:notInstalled')}</Badge>
        </div>
        <p className="text-xs text-muted"><span>{t('models:configPath')} </span><code dir="ltr" className="break-all">{target.configPath}</code></p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" disabled={!connection.hasKey} loading={busyId === target.appId}
            onClick={() => void run(target.appId, () => ipc.providerConnectionInstall(connection.id, target.appId), t('models:installSucceeded'))}>{t('models:install')}</Button>
          {target.installed && <Button size="sm" variant="danger" loading={busyId === target.appId}
            onClick={() => void run(target.appId, () => ipc.providerConnectionUninstall(connection.id, target.appId).then(() => ipc.providerConnectionInstalls(connection.id)), t('models:uninstallSucceeded'))}>{t('models:uninstall')}</Button>}
        </div>
      </li>)}
    </ul>}
  </Modal>;
}

export function OpenCodeApiTab() {
  const { t } = useTranslation(['models', 'common', 'connectionsUx']);
  const [connections, setConnections] = useState<ProviderConnection[] | null>(null);
  const [draft, setDraft] = useState<ProviderConnection | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    void ipc.providerConnections().then(items => { if (active) setConnections(items); }).catch(cause => { if (active) setError(cause); });
    return () => { active = false; };
  }, []);
  const run = async (id: string, action: () => Promise<void>) => {
    if (busy) return;
    setBusy(id); setError(null); setMessage('');
    try { await action(); } catch (cause) { setError(cause); } finally { setBusy(null); }
  };
  const raw = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  const installError = raw.startsWith('providerInstall:') ? raw.slice('providerInstall:'.length) : null;
  const custom = connections?.filter(connection => connection.providerId === 'custom') ?? [];
  return <section className="vh-card space-y-4">
    <h2 className="font-bold">{t('models:openCodeTab')}</h2>
    <p className="text-sm leading-7">{t('models:openCodeTabHint')}</p>
    <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={() => { setEditing(false); setDraft(makeConnection(CUSTOM_PRESET)); }}>{t('models:customAppSetupAction')}</Button><Link className="vh-button vh-button-secondary" to="/connections/api">{t('models:title')}</Link></div>
    {error != null && <ErrorNotice error={error} message={installError ? t(`models:providerInstall.${installError}`, { defaultValue: t('models:installFailed') }) : undefined} />}
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {connections === null ? (error == null && <p role="status">{t('common:loading')}</p>) : custom.length === 0 ? <p className="text-sm text-muted">{t('models:openCodeNoCustom')}</p> : <ul className="space-y-4">
      {custom.map(connection => <li key={connection.id} className="space-y-3 rounded-lg border border-border p-4" data-testid={`opencode-connection-${connection.id}`}>
        <div className="flex flex-wrap items-center gap-2"><strong dir={textDirection(connection.name)}>{connection.name}</strong><code dir="ltr" className="break-all text-sm">{connection.baseUrl}</code></div>
        <p className="text-sm">{t('models:modelId')}: {connection.modelId ? <code dir="ltr">{connection.modelId}</code> : t('models:noModelSelected')}</p>
        <ModelLookup load={() => ipc.providerConnectionModels(connection.id)} onSelect={modelId => void run(connection.id, async () => { setConnections(await ipc.providerConnectionSave({ ...connection, modelId })); setMessage(t('models:openCodeModelSaved')); })} />
        <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => { setEditing(true); setDraft(connection); }}>{t('common:edit')}</Button><Button size="sm" variant="primary" disabled={!connection.hasKey || !connection.modelId.trim() || busy !== null} loading={busy === connection.id} onClick={() => void run(connection.id, async () => { await ipc.providerConnectionInstall(connection.id, 'opencode'); setMessage(t('models:openCodeApplied')); })}>{t('models:openCodeApply')}</Button></div>
        {(!connection.hasKey || !connection.modelId.trim()) && <p className="text-sm text-muted">{t('models:openCodeNeedsKeyAndModel')}</p>}
      </li>)}
    </ul>}
    {draft && <ConnectionEditor connection={draft} existing={editing} otherNames={(connections ?? []).filter(item => item.id !== draft.id).map(item => item.name)} onClose={() => setDraft(null)} onSaved={saved => { setConnections(saved); setMessage(t('connectionsUx:connectionSaved')); }} />}
  </section>;
}

export function ModelsPage() {
  const { t, i18n } = useTranslation(['models', 'connectionsUx', 'common', 'apps']);
  const { apps, providers } = useCatalog();
  const [params, setParams] = useSearchParams();
  const lang = contentLanguage(i18n.language);
  const selected = params.get('provider') ?? '';
  const [connections, setConnections] = useState<ProviderConnection[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [noteEditing, setNoteEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<ProviderConnection | null>(null);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<ProviderConnection | null>(null);
  const [testing, setTesting] = useState<ProviderConnection | null>(null);
  const [installing, setInstalling] = useState<ProviderConnection | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, ModelList>>({});
  const [lookupRevisions, setLookupRevisions] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<Record<string, ApiTestReport>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  const operation = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const selectProvider = (id: string, button?: HTMLButtonElement) => {
    if (button) trigger.current = button;
    setNoteEditing(false);
    setMessage('');
    setReports({});
    setParams(id ? { provider: id } : {}, { replace: !id });
  };
  const reload = async () => {
    setLoading(true);
    setError(null);
    const [saved, cached, storedNotes] = await Promise.allSettled([ipc.providerConnections(), ipc.providerConnectionCachedModels(), ipc.providerNotes()]);
    if (storedNotes.status === 'fulfilled') setNotes(storedNotes.value); else setError(storedNotes.reason);
    if (saved.status === 'fulfilled') setConnections(saved.value);
    else setError(saved.reason);
    if (cached.status === 'fulfilled') setSnapshots(cached.value);
    else if (saved.status === 'fulfilled') setError(cached.reason);
    setLoading(false);
  };
  useEffect(() => { void reload(); }, []);
  // One place builds the provider rows: catalog providers first, then rows that only
  // exist because of a saved connection or a note.
  const rows = useMemo(() => {
    const map = new Map<string, ProviderRow>();
    for (const provider of providers) {
      // Anthropic and OpenAI manifests back the custom fills and the Claude presets;
      // they are not catalogue rows of their own any more.
      if (provider.id === 'custom-openai-compatible' || provider.id === 'anthropic' || provider.id === 'openai') continue;
      map.set(provider.id, { id: provider.id, name: provider.name, provider, connections: [] });
    }
    for (const connection of connections) {
      const id = connection.providerId === 'custom' ? `custom:${connection.baseUrl.replace(/\/$/, '')}` : catalogId(connection.providerId);
      let row = map.get(id);
      if (!row) { row = { id, name: id.startsWith('custom:') ? id.slice(7) : connection.name, connections: [] }; map.set(id, row); }
      row.connections.push(connection);
    }
    for (const id of Object.keys(notes)) if (!map.has(id)) map.set(id, { id, name: id.startsWith('custom:') ? id.slice(7) : id, connections: [] });
    return Array.from(map.values()).sort((a, b) =>
      priority(a.id) - priority(b.id) ||
      Number(b.connections.length > 0) - Number(a.connections.length > 0) ||
      a.name.localeCompare(b.name));
  }, [providers, connections, notes]);
  const row = rows.find(item => item.id === selected);
  const provider = row?.provider;
  const preset = row ? PRESETS.find(item => catalogId(item.providerId) === row.id) : undefined;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailId = useId();
  useEffect(() => {
    if (!row || loading) return;
    const frame = requestAnimationFrame(() => headingRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [row?.id, loading]);

  const startNew = (providerId?: string) => { setEditing(false); setError(null); setDraft({ ...makeConnection(PRESETS.find((p) => p.providerId === providerId) ?? PRESETS.find((p) => p.providerId === 'custom')!), modelId: '' }); };
  const act = async (fn: () => Promise<void>) => { if (operation.current) return; operation.current = true; setBusy(true); setError(null); setMessage(''); try { await fn(); } catch (cause) { setError(cause); } finally { operation.current = false; setBusy(false); } };
  const savedRows = rows.filter(item => item.connections.length > 0);
  const suggested = rows.filter(item => item.provider && PRESETS.some(preset => catalogId(preset.providerId) === item.id));
  return <div className="mx-auto w-full max-w-[1200px] space-y-8">
    <PageHeader title={t('models:title')} titleAside={<Tooltip text={t('models:noAutomaticInjection')} />}
      actions={<Button variant="primary" aria-pressed={adding} onClick={() => preset ? startNew(preset.providerId) : setAdding(value => !value)}><Plus size={16} aria-hidden="true" />{t('models:addConnection')}</Button>} />
    <div className="space-y-2 rounded-lg border border-border p-3 text-sm"><p>{t('models:customAppSetupHint')}</p><div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => startNew()}>{t('models:customAppSetupAction')}</Button><Link className="vh-button vh-button-secondary" to="/app/opencode?tab=api">{t('models:openCodeOpenTab')}</Link></div></div>
    {error != null && !deleting && !testing && !installing && <ErrorNotice error={error} onRetry={() => void reload()} />}
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {loading ? <p role="status">{t('common:loading')}</p> : <>
      <section className="space-y-3" aria-labelledby="saved-connections-title" data-testid="saved-connections">
        <h2 id="saved-connections-title" className="font-bold">{t('models:savedConnections')}</h2>
        {savedRows.length ? <ul className="space-y-3">
          {savedRows.flatMap(item => item.connections.map(connection => <li key={connection.id} className="rounded-lg border border-border p-3" data-testid={`connection-row-${connection.id}`}>
            <div className="flex flex-wrap items-center gap-3">
              <ProviderLogo id={item.provider?.logo ?? item.id} name={item.name} />
              <div className="model-saved-identity"><strong dir={textDirection(connection.name)}>{connection.name}</strong>
                <span className="model-saved-meta">
                  {connection.modelId && <code dir="ltr" className="ltr-tech">{connection.modelId}</code>}
                  <Badge tone={connection.hasKey || PRESETS.find(p => p.providerId === connection.providerId)?.requiresKey === false ? 'success' : 'warning'}>{t(PRESETS.find(p => p.providerId === connection.providerId)?.requiresKey === false ? 'connectionsUx:noKeyNeeded' : connection.hasKey ? 'models:keyStored' : 'models:keyMissing')}</Badge>
                </span>
              </div>
              <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-48 sm:flex-1"><code dir="ltr" className="min-w-0 flex-1 break-all">{connection.baseUrl}</code><span className="model-copy-url"><CopyButton text={connection.baseUrl} label={`${t('common:copy')} ${t('models:baseUrl')}`} /></span></div>
              {connection.hasKey && <div className="flex items-center gap-2"><code aria-label={t('models:keyStored')}>••••••••••••</code><Button size="sm" variant="ghost" aria-label={`${t('common:copy')} ${t('models:apiKey')}`} onClick={() => void act(async () => { await ipc.providerConnectionCopyKey(connection.id); setMessage(t('common:copied')); })}><Copy size={16} aria-hidden="true" /></Button></div>}
              <Button size="sm" onClick={event => selectProvider(item.id, event.currentTarget)}>{t('ux:details')}</Button>
              <Button size="sm" onClick={() => { setError(null); setInstalling(connection); }}>{t('models:installOnApp')}</Button>
              <Button size="sm" onClick={() => { setEditing(true); setDraft({ ...connection }); }}>{t('common:edit')}</Button>
              <Button size="sm" variant="danger" aria-label={t('connectionsUx:deleteConnectionNamed', { name: connection.name })} onClick={() => { setError(null); setDeleting(connection); }}><Trash2 size={16} aria-hidden="true" /></Button>
            </div>
          </li>))}
        </ul> : <p className="text-sm text-muted">{t('models:noConnections')}</p>}
      </section>
      <section className="space-y-3" aria-labelledby="suggested-providers-title">
        <h2 id="suggested-providers-title" className="font-bold">{t('models:suggestedProviders')}</h2>
        {adding && <p role="status" className="text-sm text-muted">{t('models:chooseProviderToAdd')}</p>}
        <ul className="model-workspace-list" data-testid="provider-list">
          {suggested.map(item => <li key={item.id}>
            <button type="button" className="model-provider-row" aria-pressed={item.id === selected}
              data-testid={`provider-${item.id}`} onClick={event => {
                if (adding) {
                  const preset = PRESETS.find(p => catalogId(p.providerId) === item.id);
                  if (preset) { setAdding(false); startNew(preset.providerId); }
                } else selectProvider(item.id, event.currentTarget);
              }}>
              <ProviderLogo id={item.provider?.logo ?? item.id} name={item.name} />
              <span className="model-provider-body">
                <bdi className="model-provider-name">{item.name}</bdi>
                <span className="model-provider-meta">{costProviders.includes(item.id)
                  ? t(`models:providerCost.${item.id}`)
                  : t(item.id === 'ollama' ? 'models:filters.local' : item.id === 'cerebras' ? 'models:startingCredit' : `ux:${item.provider!.freeAccess}`)}</span>
              </span>
            </button>
          </li>)}
        </ul>
        <Button onClick={() => startNew()}>{t('models:tryCustom')}</Button>
      </section>
      {row && <section className="model-workspace-detail space-y-5" aria-labelledby={detailId}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="model-detail-head">
            <ProviderLogo id={provider?.logo ?? row.id} name={row.name} />
            <h2 id={detailId} ref={headingRef} tabIndex={-1} className="text-lg font-bold" dir={textDirection(row.name)}>{row.name}</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => { selectProvider(''); trigger.current?.focus(); }}>{t('common:close')}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {preset && <Button variant="primary" size="sm" aria-label={`${t('models:addConnection')}: ${row.name}`} onClick={() => startNew(preset.providerId)}><Plus size={16} aria-hidden="true" />{t('models:addConnection')}</Button>}
          {provider && <>
            <Button size="sm" onClick={() => void act(async () => { await openUrl(provider.keyUrl ?? provider.officialUrl); })}>
              <ExternalLink size={15} aria-hidden="true" />{t(provider.requiresApiKey ? 'models:openKeyPortal' : 'models:openProvider')}
            </Button>
            <Tooltip text={contentText(provider.notes, lang)} />
          </>}
        </div>
            <section className="space-y-2"><h3 className="font-bold">{t('models:note')}</h3>{noteEditing ? <><textarea aria-label={t('models:note')} className="vh-input w-full" rows={4} dir={textDirection(noteDraft)} value={noteDraft} onChange={event => setNoteDraft(event.target.value)} /><div className="flex gap-2"><Button size="sm" onClick={() => setNoteEditing(false)}>{t('common:cancel')}</Button><Button size="sm" variant="primary" loading={busy} onClick={() => void act(async () => { setNotes(await ipc.providerNoteSave(row.id, noteDraft)); setNoteEditing(false); })}>{t('common:save')}</Button></div></> : <><p className="whitespace-pre-wrap" dir={textDirection(notes[row.id] || t('models:noNote'))}>{notes[row.id] || t('models:noNote')}</p><Button size="sm" onClick={() => { setNoteDraft(notes[row.id] ?? ''); setNoteEditing(true); }}>{t('common:edit')}</Button></>}</section>
            {row.connections.length > 0 && <section className="space-y-3"><h3 className="font-bold">{t('models:savedConnections')}</h3><div className="vh-record-list">{row.connections.map((connection) => {
        const preset = PRESETS.find((p) => p.providerId === connection.providerId); const provider = providers.find((p) => p.id === catalogId(connection.providerId));
        const officialModelList = connection.providerId === WORKERS_AI ? provider?.modelsDocUrl : undefined;
        const compatibility = provider ? apps.flatMap((app) => { const status = provider.supportedApps[app.id]; return status && status !== 'unknown' ? [{ app, status }] : []; }) : [];
        return <Card key={connection.id} className="space-y-4" data-testid={`connection-${connection.id}`}>
          <div className="flex flex-wrap items-start gap-4"><div className="min-w-0 flex-1"><h3 className="break-words text-base font-bold" dir={textDirection(connection.name)}>{connection.name}</h3><p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">{connection.modelId && <code dir="ltr" className="break-all">{connection.modelId}</code>}<span aria-hidden="true">·</span><span dir="ltr">{origin(connection.baseUrl)}</span></p><div className="mt-2 flex flex-wrap gap-2"><Badge tone="muted">{preset?.name ?? connection.providerId}</Badge><Badge tone={preset?.requiresKey === false || connection.hasKey ? 'success' : 'warning'}>{t(preset?.requiresKey === false ? 'connectionsUx:noKeyNeeded' : connection.hasKey ? 'models:keyStored' : 'models:keyMissing')}</Badge></div></div><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || !connection.modelId.trim()} title={!connection.modelId.trim() ? t('models:testNeedsModel') : undefined} onClick={() => { setError(null); setTesting(connection); }}><Zap size={16} aria-hidden="true" />{t('models:testConnection')}</Button><Button size="sm" onClick={() => { setError(null); setInstalling(connection); }}>{t('models:installOnApp')}</Button><Button size="sm" onClick={() => { setEditing(true); setDraft({ ...connection }); }}>{t('common:edit')}</Button><Button size="sm" variant="danger" aria-label={t('connectionsUx:deleteConnectionNamed', { name: connection.name })} onClick={() => { setError(null); setDeleting(connection); }}><Trash2 size={16} aria-hidden="true" />{t('common:delete')}</Button></div></div>
          {officialModelList ? (
            <Button size="sm" disabled={busy} onClick={() => void act(async () => { await openUrl(officialModelList); })}>
              <ExternalLink size={15} aria-hidden="true" />{t('models:openOfficialModels')}
            </Button>
          ) : connection.providerId !== WORKERS_AI && (
            <ModelLookup key={lookupRevisions[connection.id] ?? 0} initial={snapshots[connection.id]} load={() => ipc.providerConnectionModels(connection.id)} />
          )}
          <Disclosure title={t('ux:details')} className="vh-inline-disclosure">
          <div className="grid gap-3 sm:grid-cols-2"><div className="min-w-0"><div className="text-sm text-muted">{t('models:baseUrl')}</div><div className="mt-1 flex items-start gap-2"><code dir="ltr" className="min-w-0 flex-1 break-all text-sm">{connection.baseUrl}</code><CopyButton text={connection.baseUrl} label={t('common:copy')} /></div></div><div className="min-w-0"><div className="text-sm text-muted">{t('models:modelId')}</div><div className="mt-1 flex items-start gap-2">{connection.modelId ? <><code dir="ltr" className="min-w-0 flex-1 break-all text-sm">{connection.modelId}</code><CopyButton text={connection.modelId} label={t('common:copy')} /></> : <span className="text-sm text-muted">{t('models:noModelSelected')}</span>}</div></div></div>
          {connection.modelId && <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-medium">{t('models:whereToUse')}</summary><p className="mt-3 text-sm leading-7 text-muted">{t('models:manualSetup', { provider: preset?.name ?? connection.providerId, model: connection.modelId })}</p><ul className="mt-3 space-y-2 text-sm">{compatibility.length ? compatibility.map(({ app, status }) => <li key={app.id}><Link className="text-primary underline underline-offset-4" to={`/app/${app.id}`}>{app.name}</Link> — {t(`models:compatibilityStatus.${status}`)}</li>) : <li className="text-muted">{t('models:noVerifiedTools')}</li>}</ul></details>}
          </Disclosure>
          {reports[connection.id] && <ConnectionReport report={reports[connection.id]!} />}
        </Card>;
      })}</div></section>}
      </section>}
    </>}
    {draft && <ConnectionEditor key={draft.id} connection={draft} existing={editing} otherNames={connections.filter(item => item.id !== draft.id).map(item => item.name.trim())} onClose={() => setDraft(null)} onSaved={(saved, lookupChanged) => {
      setConnections(saved);
      const savedConnection = saved.find(item => item.id === draft.id);
      if (savedConnection) selectProvider(savedConnection.providerId === 'custom' ? `custom:${savedConnection.baseUrl.replace(/\/$/, '')}` : catalogId(savedConnection.providerId));
      if (lookupChanged) {
        setSnapshots(({ [draft.id]: _, ...remaining }) => remaining);
        setLookupRevisions(current => ({ ...current, [draft.id]: (current[draft.id] ?? 0) + 1 }));
      }
      setReports({});
      setMessage(t('connectionsUx:connectionSaved'));
    }} />}
    <Modal open={!!deleting} title={t('connectionsUx:deleteConnection')} onClose={() => setDeleting(null)} busy={busy}><p className="text-sm leading-7">{t('connectionsUx:deleteConnectionHint', { name: deleting?.name })}</p>{error != null && <ErrorNotice error={error} />}<div className="mt-5 flex justify-end gap-2"><Button disabled={busy} onClick={() => setDeleting(null)}>{t('common:cancel')}</Button><Button variant="danger" loading={busy} onClick={() => void act(async () => { if (!deleting) return; setConnections(await ipc.providerConnectionDelete(deleting.id)); setReports((current) => { const next = { ...current }; delete next[deleting.id]; return next; }); setDeleting(null); setMessage(t('connectionsUx:connectionDeleted')); })}>{t('common:delete')}</Button></div></Modal>
    <Modal open={!!testing} title={t('models:testConnection')} onClose={() => setTesting(null)} busy={busy}><p className="text-sm leading-7">{t('models:testConsent')}</p>{error != null && <ErrorNotice error={error} />}<div className="mt-5 flex justify-end gap-2"><Button disabled={busy} onClick={() => setTesting(null)}>{t('common:cancel')}</Button><Button variant="primary" loading={busy} onClick={() => void act(async () => { if (!testing) return; const report = await ipc.providerConnectionTest(testing.id); setReports((current) => ({ ...current, [testing.id]: report })); setTesting(null); })}>{t('common:confirm')}</Button></div></Modal>
    {installing && <InstallOnAppModal connection={installing} onClose={() => setInstalling(null)} />}
  </div>;
}
