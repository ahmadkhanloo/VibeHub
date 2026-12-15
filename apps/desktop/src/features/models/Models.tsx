import { Disclosure } from '@/components/Disclosure';
import { Tooltip } from '@/components/Tooltip';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { textDirection } from '@/lib/text-direction';
import { contentLanguage, contentText } from '@/lib/content-language';
import { Link, useSearchParams } from 'react-router-dom';
import { Copy, ExternalLink, Eye, EyeOff, KeyRound, List, Plus, Save, Trash2, Zap } from 'lucide-react';
import { Badge, Button, CopyButton, ErrorNotice, Input, Modal, PageHeader } from '@/components/ui';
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
    <div className={field ? 'api-editor-model-line' : undefined}>
      {field}
      <Button size="sm" loading={busy} onClick={() => void refresh()}>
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
  const resetLookup = () => { setPreviewReport(null); setConfirmPreview(false); setLookupRevision(revision => revision + 1); };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const presets = forClaude ? CLAUDE_PRESETS : PRESETS;
  const preset = presets.find((p) => p.providerId === draft.providerId);
  const providerManifest = bundledProviders.find(p => p.id === catalogId(draft.providerId));
  const officialModelList = draft.providerId === WORKERS_AI ? providerManifest?.modelsDocUrl : undefined;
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
    if (!usingSavedKey && preset?.requiresKey !== false && !key.trim()) validation.key = t('models:keyRequired');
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
  const providerPortal = providerManifest && <Button type="button" size="sm" variant="ghost" className="model-editor-key-link" onClick={() => void openUrl(providerManifest.keyUrl ?? providerManifest.officialUrl).catch(setError)}><ExternalLink size={15} aria-hidden="true" />{t(providerManifest.requiresApiKey ? 'models:openKeyPortal' : 'models:openProvider')}</Button>;
  const modelField = <label className="block space-y-2 text-sm" htmlFor={`${id}-model`}><span className="block font-medium">{t(forClaude ? 'models:modelId' : 'models:optionalModelId')}</span><Input id={`${id}-model`} dir="ltr" className="ltr-tech" value={draft.modelId} maxLength={256} onChange={(e) => { setPreviewReport(null); setConfirmPreview(false); setDraft({ ...draft, modelId: e.target.value }); }} {...errorProps('model')} />{fieldError('model')}</label>;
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

  return <Modal open compact title={t(existing ? 'models:editConnection' : 'models:newConnection')} onClose={close} busy={busy} footer={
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
    <form id={`${id}-form`} onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate className="api-notebook-form">
      <fieldset disabled={busy} className="api-notebook-fields">
        <label className="block space-y-2 text-sm"><span className="block font-medium">{t('models:provider')}</span><select className="h-10 w-full rounded-lg border border-border bg-surface px-3" value={draft.providerId} onChange={(e) => { const selected = presets.find((p) => p.providerId === e.target.value)!; resetLookup(); setKey(''); setDraft({ ...draft, providerId: selected.providerId, baseUrl: selected.baseUrl, modelId: forClaude ? selected.modelId : '', name: forClaude && selected.providerId === 'custom' ? '' : selected.name, hasKey: false }); }}>{presets.map((p) => <option key={p.providerId} value={p.providerId}>{forClaude && p.providerId === 'custom' ? t('models:claudeCustomEndpoint') : p.name}</option>)}{forClaude && <option disabled value="nvidia">NVIDIA NIM</option>}</select></label>
        {forClaude && <p className="text-sm text-muted">{t('models:nvidiaClaudeUnavailable')} <Link className="vh-link" to="/connections/api?provider=nvidia-build">NVIDIA NIM</Link></p>}
        <label className="block space-y-2 text-sm" htmlFor={`${id}-name`}><span className="block font-medium">{t('models:connectionName')}</span><Input id={`${id}-name`} data-autofocus dir={textDirection(draft.name)} value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} {...errorProps('name')} />{fieldError('name')}{duplicateName && <p role="status" className="text-sm text-warning">{t('models:duplicateNameWarning')}</p>}</label>
        <div className="space-y-2 text-sm">
          <div className="model-editor-label">
            <label className="font-medium" htmlFor={`${id}-url`}>{t('models:baseUrl')}</label>
            {draft.providerId === 'custom' && !forClaude && <div className="model-editor-presets" aria-label={t('models:customPresetsHint')} role="group">
              <Button size="sm" variant="ghost" type="button" onClick={() => changeUrl('https://api.anthropic.com')}>Anthropic</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => changeUrl('https://api.openai.com/v1')}>OpenAI</Button>
            </div>}
          </div>
          <Input id={`${id}-url`} dir="ltr" className="ltr-tech" value={draft.baseUrl} onChange={event => changeUrl(event.target.value)} {...errorProps('url')} />
          {fieldError('url')}
          {needsWorkersAccountId && !errors.url && <p className="text-muted">{t('models:workersAccountId')}</p>}
        </div>
        {preset?.requiresKey === false && providerPortal && <div>{providerPortal}</div>}

        {preset?.requiresKey !== false && <div className="space-y-2 text-sm"><div className="model-editor-label"><span className="flex items-center gap-2 font-medium" id={`${id}-key-label`}><KeyRound size={16} aria-hidden="true" />{t(existing ? 'models:replaceApiKey' : 'models:apiKey')}</span>{providerPortal}</div><span className="relative block" dir="ltr"><Input id={`${id}-key`} aria-labelledby={`${id}-key-label`} type={showKey ? 'text' : 'password'} dir="ltr" className="ltr-tech pe-11" autoComplete="new-password" value={key} onChange={(e) => { resetLookup(); setKey(e.target.value); }} {...errorProps('key')} placeholder={existing && draft.hasKey ? t('models:leaveBlankToKeep') : ''} /><Button size="sm" variant="ghost" type="button" className="absolute top-1/2 -translate-y-1/2" style={{ insetInlineEnd: 6 }} aria-label={t(showKey ? 'models:hideKey' : 'models:showKey')} aria-pressed={showKey} onClick={() => setShowKey(value => !value)}>{showKey ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</Button></span>{fieldError('key')}</div>}
      </fieldset>
      <section className="api-editor-model">

        {officialModelList ? <>{modelField}<Button type="button" size="sm" onClick={() => void openUrl(officialModelList).catch(setError)}><ExternalLink size={15} aria-hidden="true" />{t('models:openOfficialModels')}</Button></> : <ModelLookup field={modelField} key={lookupRevision} load={usingSavedKey ? () => ipc.providerConnectionModels(connection.id) : preview}
        onSelect={modelId => { setPreviewReport(null); setConfirmPreview(false); setDraft(current => ({ ...current, modelId })); }} />}
      </section>
      {!forClaude && usingSavedKey && <p role="status" className="text-sm text-muted">{t('models:savedKeyInUse')}</p>}
      {previewReport && <ConnectionReport report={previewReport} />}
      {existing && draft.hasKey && <p className="text-sm leading-6 text-muted">{t('models:keyScopeChange')}</p>}
      <details className="text-sm text-muted"><summary className="cursor-pointer">{t('models:keyStorageDetails')}</summary><p className="mt-2 leading-6">{t(preset?.requiresKey === false ? 'connectionsUx:noKeyNeeded' : 'models:apiKeyStoredVault')}</p></details>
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

function ClaudeConnectionModal({ connection, onClose }: { connection: ProviderConnection; onClose: () => void }) {
  const { t } = useTranslation(['models', 'common']);
  const [model, setModel] = useState(connection.modelId);
  const [result, setResult] = useState<ModelList | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [accounts, setAccounts] = useState<import('@/services/ipc').ClaudeAccount[]>([]);
  const [accountCount, setAccountCount] = useState(0);
  const [query, setQuery] = useState('');
  const [auth, setAuth] = useState<'api-key' | 'bearer'>('api-key');
  const base = connection.baseUrl.replace(/\/$/, '');
  const officialAuth = connection.providerId === 'openrouter' && ['https://openrouter.ai/api', 'https://openrouter.ai/api/v1'].includes(base) ? 'bearer' : connection.providerId === 'radeon-cloud' && ['https://developer.amd.com.cn/radeon/api', 'https://developer.amd.com.cn/radeon/api/v1'].includes(base) ? 'api-key' : undefined;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const refreshAccounts = async () => { const data = await ipc.claudeAccounts('list'); setAccountCount(data.accounts.length); setAccounts(data.accounts.filter(account => account.connectionId === connection.id)); };
  useEffect(() => { void refreshAccounts().catch(setError); }, [connection.id]);
  const add = async () => {
    setBusy(true); setError(null);
    try { const ids = selected.size ? [...selected] : [model.trim()]; const additional = ids.filter(id => !accounts.some(account => account.model === id)).length; if (accountCount + additional > 16) throw new Error(t('models:claudeAccountLimit')); for (const id of ids) { const result = await ipc.claudeAccounts('importConnection', { connectionId: connection.id, modelId: id, authHeader: officialAuth ?? auth, name: `${connection.name} · ${id}` }); if (result.nativePreview) throw new Error(t('models:claudePreviewOnly')); } await refreshAccounts(); setSaved(true); }
    catch (cause) { setError(cause); await refreshAccounts().catch(() => undefined); } finally { setBusy(false); }
  };
  return <Modal open title={t('models:manageClaude')} onClose={onClose} busy={busy}>
    <div className="space-y-4"><p className="text-sm">{t('models:claudeImportHint')}</p>
      <label className="block space-y-2"><span>{t('models:modelId')}</span><Input dir="ltr" value={model} maxLength={256} onChange={event => setModel(event.target.value)} /></label>
      {accounts.length > 0 && <ul className="vh-open-installed">{accounts.map(account => <li key={account.id} className="flex flex-wrap gap-2 items-center"><code dir="ltr">{account.model}</code><Button size="sm" disabled={busy || account.active} onClick={async () => { setBusy(true); setError(null); try { await ipc.claudeAccounts('track'); await ipc.claudeAccounts('apply', { id: account.id }); await refreshAccounts(); } catch (cause) { setError(cause); } finally { setBusy(false); } }}>{t('models:codexSelect')}</Button><Button size="sm" variant="danger" disabled={busy} aria-label={t('models:claudeRemoveModel', { model: account.model })} onClick={async () => { setBusy(true); setError(null); try { await ipc.claudeAccounts('removeConnectionModel', { id: account.id }); await refreshAccounts(); } catch (cause) { setError(cause); } finally { setBusy(false); } }}>{t('common:delete')}</Button></li>)}</ul>}
      <Button size="sm" disabled={busy || !connection.hasKey} onClick={async () => { setBusy(true); setError(null); try { const data = await ipc.providerConnectionModels(connection.id); setResult(data); setSelected(new Set()); } catch (cause) { setError(cause); } finally { setBusy(false); } }}>{t('models:listModels')}</Button>
      {result && <div className="vh-open-models"><label><input type="checkbox" checked={!!result.models.length && selected.size === result.models.length} onChange={event => setSelected(event.target.checked ? new Set(result.models.map(m => m.id)) : new Set())} /> {t('models:openCodeSelectAll')}</label><input className="vh-input" type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label={t('models:searchModels')} /><ul>{result.models.filter(m => m.id.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 80).map(item => <li key={item.id}><label><input type="checkbox" checked={selected.has(item.id)} onChange={event => setSelected(current => { const next = new Set(current); if (event.target.checked) next.add(item.id); else next.delete(item.id); return next; })} /><code dir="ltr">{item.id}</code></label></li>)}</ul></div>}
      <label className="block space-y-2"><span>{t('models:claudeAuthentication')}</span><select className="vh-input w-full" value={officialAuth ?? auth} disabled={!!officialAuth} onChange={event => setAuth(event.target.value as typeof auth)}><option value="api-key">x-api-key</option><option value="bearer">Bearer</option></select></label>
      {!connection.hasKey && <p className="text-sm text-warning">{t('models:installNeedsKey')}</p>}
      {error != null && <ErrorNotice error={error} />}
      {saved && <p role="status">{t('models:claudeImported')}</p>}
      <p className="text-sm text-muted">{t('models:claudeMultiHint')}</p><div className="flex flex-wrap gap-2"><Button variant="primary" loading={busy} disabled={!connection.hasKey || (!model.trim() && !selected.size) || busy} onClick={() => void add()}>{t('models:claudeImport')}</Button><Link className="vh-button vh-button-secondary" to="/accounts?app=claude-code">{t('models:claudeAccountsLink')}</Link></div>
    </div>
  </Modal>;
}

// Writes a saved connection into a coding app's own config file (OpenCode, Codex),
// so the app keeps working without VibeHub running.
function InstallOnAppModal({ connection, appId, onClose }: { connection: ProviderConnection; appId: 'opencode' | 'chatgpt'; onClose: () => void }) {
  const { t } = useTranslation('models');
  return <Modal open title={t(appId === 'opencode' ? 'manageOpenCode' : 'manageCodex')} onClose={onClose}>
    {appId === 'opencode' ? <OpenCodeProviderRow connection={connection} /> : <CodexModels connection={connection} />}
  </Modal>;
}

function CodexModels({ connection }: { connection: ProviderConnection }) {
  const { t } = useTranslation(['models', 'common']);
  const [target, setTarget] = useState<ProviderInstallTarget | null>(null);
  const [result, setResult] = useState<ModelList | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  const refresh = async () => { const r = await ipc.providerConnectionInstalls(connection.id, 'chatgpt'); setTarget(r.targets[0] ?? null); };
  useEffect(() => { void refresh().catch(setError); }, [connection.id]);
  const act = async (fn: () => Promise<void>) => { setBusy(true); setError(null); setMessage(''); try { await fn(); await refresh(); } catch (cause) { setError(cause); } finally { setBusy(false); } };
  return <div className="space-y-4">
    <p>{t('models:codexProfilesHint')}</p>
    <p className="text-sm text-muted">{t('models:installOnAppHint')}</p>
    {target?.models.length ? <ul className="vh-open-installed">{target.models.map(model => <li key={model} className="flex flex-wrap items-center gap-2"><code dir="ltr">{model}</code><Button size="sm" disabled={busy} onClick={() => void act(async () => { await ipc.providerConnectionSelectCodex(connection.id, model); setMessage(t('models:codexModelSelected')); })}>{t('models:codexSelect')}</Button><Button size="sm" variant="danger" disabled={busy} aria-label={t('models:codexRemoveModel', { model })} onClick={() => void act(async () => { await ipc.providerConnectionUninstall(connection.id, 'chatgpt', model); })}>{t('common:delete')}</Button></li>)}</ul> : <p>{t('models:openCodeNoInstalledModels')}</p>}
    <Button size="sm" disabled={busy || !connection.hasKey} onClick={() => void act(async () => { const r = await ipc.providerConnectionModels(connection.id); setResult(r); setSelected(new Set(r.models.map(m => m.id))); })}>{t('models:listModels')}</Button>
    {result && <div className="vh-open-models"><label><input type="checkbox" checked={!!result.models.length && selected.size === result.models.length} onChange={event => setSelected(event.target.checked ? new Set(result.models.map(m => m.id)) : new Set())} /> {t('models:openCodeSelectAll')}</label><input className="vh-input" type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label={t('models:searchModels')} /><ul>{result.models.filter(m => m.id.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 80).map(model => <li key={model.id}><label><input type="checkbox" checked={selected.has(model.id)} onChange={event => setSelected(current => { const next = new Set(current); if (event.target.checked) next.add(model.id); else next.delete(model.id); return next; })} /><code dir="ltr">{model.id}</code></label></li>)}</ul>{result.models.length > 80 && <p>{t('models:codexFirstModels')}</p>}<Button variant="primary" disabled={busy || !selected.size} onClick={() => void act(async () => { await ipc.providerConnectionInstall(connection.id, 'chatgpt', [...selected]); setMessage(t('models:installSucceeded')); })}>{t('models:codexAddModels')}</Button></div>}
    {target?.installed && <Button variant="danger" disabled={busy} onClick={() => void act(async () => { await ipc.providerConnectionUninstall(connection.id, 'chatgpt'); })}>{t('models:uninstall')}</Button>}
    {error != null && <ErrorNotice error={error} />}{message && <p role="status">{message}</p>}
  </div>;
}

function OpenCodeEditor({ connection, existing, onClose, onSaved }: { connection: ProviderConnection; existing: boolean; onClose: () => void; onSaved: (items: ProviderConnection[]) => void }) {
  const { t } = useTranslation(['models', 'common', 'connectionsUx']);
  const id = useId();
  const [draft, setDraft] = useState({ ...connection, name: existing ? connection.name : '' });
  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [lookupRevision, setLookupRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const hostChanged = origin(draft.baseUrl) !== origin(connection.baseUrl);
  const hasSavedKey = existing && connection.hasKey && !hostChanged;
  const officialModelList = draft.providerId === WORKERS_AI
    ? bundledProviders.find(provider => provider.id === WORKERS_AI)?.modelsDocUrl
    : undefined;
  const previewModels = async () => {
    const baseUrl = draft.baseUrl.trim();
    if (hasSavedKey && !key.trim() && baseUrl === connection.baseUrl) return ipc.providerConnectionModels(connection.id);
    return ipc.providerConnectionPreviewModels(draft.providerId, baseUrl, key.trim() || undefined);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!draft.name.trim()) next.name = t('connectionsUx:required');
    if (/[\u0000-\u001f\u007f]/.test(draft.modelId)) next.model = t('connectionsUx:modelInvalid');
    try {
      const url = new URL(draft.baseUrl.trim());
      const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password || url.search || url.hash) throw new Error();
    } catch { next.url = t('connectionsUx:urlInvalid'); }
    if (!hasSavedKey && !key.trim()) next.key = t('models:keyRequired');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true); setError(null);
    try {
      const saved = await ipc.providerConnectionSave({ ...draft, name: draft.name.trim(), baseUrl: draft.baseUrl.trim(), modelId: draft.modelId.trim(), hasKey: hasSavedKey || !!key.trim() }, key.trim() || undefined);
      setKey(''); onSaved(saved); onClose();
    } catch (cause) { setError(cause); } finally { setBusy(false); }
  };
  return <Modal open compact title={t(existing ? 'models:openCodeEditProvider' : 'models:openCodeAddProvider')} onClose={onClose} busy={busy} footer={<div className="flex justify-end gap-2"><Button onClick={onClose} disabled={busy}>{t('common:cancel')}</Button><Button form={`${id}-form`} type="submit" variant="primary" loading={busy}>{t('common:save')}</Button></div>}>
    <form id={`${id}-form`} className="vh-open-provider-form" onSubmit={event => void submit(event)} noValidate>
      <label htmlFor={`${id}-name`}><span>{t('models:openCodeProviderName')}</span><Input id={`${id}-name`} data-autofocus value={draft.name} maxLength={120} placeholder="Acme AI" onChange={event => setDraft({ ...draft, name: event.target.value })} aria-invalid={!!errors.name} />{errors.name && <span role="alert" className="text-danger">{errors.name}</span>}</label>
      <label htmlFor={`${id}-url`}><span>{t('models:baseUrl')}</span><Input id={`${id}-url`} dir="ltr" value={draft.baseUrl} placeholder="https://api.example.com/v1" onChange={event => { setKey(''); setLookupRevision(current => current + 1); setDraft({ ...draft, baseUrl: event.target.value }); }} aria-invalid={!!errors.url} />{errors.url && <span role="alert" className="text-danger">{errors.url}</span>}</label>
      <label htmlFor={`${id}-key`}><span>{t('models:apiKey')}</span><span className="vh-open-key"><Input id={`${id}-key`} dir="ltr" type={showKey ? 'text' : 'password'} autoComplete="new-password" value={key} placeholder={hasSavedKey ? t('models:leaveBlankToKeep') : 'sk-...'} onChange={event => { setKey(event.target.value); setLookupRevision(current => current + 1); }} aria-invalid={!!errors.key} /><Button variant="ghost" size="sm" aria-label={t(showKey ? 'models:hideKey' : 'models:showKey')} aria-pressed={showKey} onClick={() => setShowKey(value => !value)}>{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</Button></span>{errors.key && <span role="alert" className="text-danger">{errors.key}</span>}</label>
      <section className="api-editor-model">
        <label htmlFor={id + '-model'} className="block space-y-1 text-sm font-medium">
          <span>{t('models:optionalModelId')}</span>
          <Input id={id + '-model'} dir="ltr" value={draft.modelId} maxLength={256} onChange={event => setDraft({ ...draft, modelId: event.target.value })} aria-invalid={!!errors.model} />
          {errors.model && <span role="alert" className="text-danger">{errors.model}</span>}
        </label>
        {officialModelList ? <Button type="button" size="sm" onClick={() => void openUrl(officialModelList).catch(setError)}><ExternalLink size={15} aria-hidden="true" />{t('models:openOfficialModels')}</Button> : <ModelLookup key={lookupRevision} load={previewModels}
          onSelect={modelId => setDraft(current => ({ ...current, modelId }))} />}
      </section>
      {error != null && <ErrorNotice error={error} />}
    </form>
  </Modal>;
}

function OpenCodeProviderRow({ connection, onEdit }: { connection: ProviderConnection; onEdit?: () => void }) {
  const { t } = useTranslation(['models', 'common']);
  const [result, setResult] = useState<ModelList | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [target, setTarget] = useState<ProviderInstallTarget | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { setResult(null); setSelected(new Set()); setMessage(''); }, [connection.baseUrl, connection.hasKey]);
  const refreshInstalled = async () => {
    const data = await ipc.providerConnectionInstalls(connection.id, 'opencode');
    setTarget(data.targets.find(item => item.appId === 'opencode') ?? null);
  };
  useEffect(() => { void refreshInstalled().catch(setError); }, [connection.id]);
  const fetchModels = async () => {
    setBusy('fetch'); setError(null); setMessage('');
    try { const data = await ipc.providerConnectionModels(connection.id); setResult(data); setSelected(new Set(data.models.map(model => model.id))); }
    catch (cause) { setError(cause); } finally { setBusy(null); }
  };
  const apply = async () => {
    setBusy('apply'); setError(null); setMessage('');
    try { const data = await ipc.providerConnectionInstall(connection.id, 'opencode', [...selected]); setTarget(data.targets.find(item => item.appId === 'opencode') ?? null); setMessage(t('models:openCodeModelsApplied', { count: selected.size })); }
    catch (cause) { setError(cause); } finally { setBusy(null); }
  };
  const remove = async (modelId?: string) => {
    setBusy(modelId ?? 'remove-provider'); setError(null); setMessage('');
    try { await ipc.providerConnectionUninstall(connection.id, 'opencode', modelId); await refreshInstalled(); setConfirmRemove(false); setMessage(t(modelId ? 'models:openCodeModelRemoved' : 'models:uninstallSucceeded')); }
    catch (cause) { setError(cause); } finally { setBusy(null); }
  };
  const raw = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  const errorKey = raw.startsWith('providerInstall:') ? raw.slice('providerInstall:'.length) : null;
  const filtered = result?.models.filter(model => model.id.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) ?? [];
  const allSelected = !!result?.models.length && selected.size === result.models.length;
  return <article className="vh-open-provider" data-testid={`opencode-connection-${connection.id}`}>
    <div className="vh-open-provider-head"><span className="vh-open-provider-icon" aria-hidden="true">{connection.name.trim().slice(0, 1).toLocaleUpperCase()}</span><div className="min-w-0"><h3 dir="auto">{connection.name}</h3><span dir="ltr" className="vh-open-provider-url">{connection.baseUrl}</span></div>{onEdit && <Button size="sm" onClick={onEdit}>{t('common:edit')}</Button>}</div>
    {target?.installed && <div className="vh-open-installed"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{t('models:openCodeInstalledModels')}</strong><Button size="sm" variant="danger" disabled={busy !== null} onClick={() => setConfirmRemove(true)}>{t('models:openCodeRemoveProvider')}</Button></div>
      {target.models.length ? <ul>{target.models.map(model => <li key={model} className="flex items-center justify-between gap-2"><code dir="ltr" className="break-all">{model}</code><Button size="sm" variant="ghost" disabled={busy !== null} aria-label={t('models:openCodeRemoveNamedModel', { model })} onClick={() => void remove(model)}><Trash2 size={15} aria-hidden="true" /></Button></li>)}</ul> : <p className="text-sm text-muted">{t('models:openCodeNoInstalledModels')}</p>}
      {confirmRemove && <div role="alert" className="space-y-2"><p>{t('models:openCodeRemoveProviderConfirm')}</p><div className="flex gap-2"><Button size="sm" onClick={() => setConfirmRemove(false)}>{t('common:cancel')}</Button><Button size="sm" variant="danger" loading={busy === 'remove-provider'} onClick={() => void remove()}>{t('common:delete')}</Button></div></div>}</div>}
    <div className="vh-open-provider-actions"><Button size="sm" loading={busy === 'fetch'} disabled={busy !== null || !connection.hasKey} onClick={() => void fetchModels()}>{t(result ? 'models:refreshModels' : 'models:listModels')}</Button>{result && <span className="text-sm text-muted">{t('models:openCodeModelCount', { count: result.models.length })}</span>}</div>
    {!connection.hasKey && <p className="text-sm text-muted">{t('models:installNeedsKey')}</p>}
    {result && result.models.length > 0 && <div className="vh-open-models"><div className="vh-open-model-controls"><label><input type="checkbox" checked={allSelected} onChange={event => setSelected(event.target.checked ? new Set(result.models.map(model => model.id)) : new Set())} /> {t('models:openCodeSelectAll')}</label><input className="vh-input" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('models:searchModels')} aria-label={t('models:searchModels')} /></div><ul>{filtered.slice(0, 80).map(model => <li key={model.id}><label><input type="checkbox" checked={selected.has(model.id)} onChange={event => setSelected(current => { const next = new Set(current); if (event.target.checked) next.add(model.id); else next.delete(model.id); return next; })} /><code dir="ltr">{model.id}</code></label></li>)}</ul>{filtered.length > 80 && <p className="text-xs text-muted">{t('models:openCodeRefineSearch')}</p>}<div className="vh-open-apply"><span className="text-sm text-muted">{t('models:openCodeSelected', { count: selected.size })}</span><Button size="sm" variant="primary" loading={busy === 'apply'} disabled={busy !== null || !selected.size || !connection.hasKey} onClick={() => void apply()}>{t('models:openCodeApply')}</Button></div><p className="vh-open-secret-note">{t('models:openCodeSecretNotice')}</p></div>}
    {result?.models.length === 0 && <p className="text-sm text-muted">{t('models:noModels')}</p>}
    {error != null && <ErrorNotice error={error} message={errorKey ? t(`models:providerInstall.${errorKey}`, { defaultValue: t('models:installFailed') }) : undefined} />}
    {message && <p role="status" className="text-sm text-success">{message}</p>}
  </article>;
}

export function OpenCodeApiTab() {
  const { t } = useTranslation(['models', 'common', 'connectionsUx']);
  const [connections, setConnections] = useState<ProviderConnection[] | null>(null);
  const [draft, setDraft] = useState<ProviderConnection | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => { let active = true; void ipc.providerConnections().then(items => { if (active) setConnections(items); }).catch(cause => { if (active) setError(cause); }); return () => { active = false; }; }, []);
  const custom = connections ?? [];
  return <section className="vh-open-providers">
    <div className="vh-open-providers-heading"><div><h2>{t('models:openCodeProviders')}</h2><p>{t('models:openCodeProvidersHint')}</p></div><Button size="sm" variant="primary" onClick={() => { setEditing(false); setDraft(makeConnection(CUSTOM_PRESET)); }}><Plus size={16} />{t('models:openCodeAddProvider')}</Button></div>
    {error != null && <ErrorNotice error={error} />}
    {connections === null ? (error == null && <p role="status">{t('common:loading')}</p>) : custom.length === 0 ? <p className="vh-open-empty">{t('models:openCodeNoCustom')}</p> : <div className="vh-open-provider-list">{custom.map(connection => <OpenCodeProviderRow key={`${connection.id}-${revision}`} connection={connection} onEdit={() => { setEditing(true); setDraft(connection); }} />)}</div>}
    <Link className="vh-link text-sm" to="/connections/api">{t('models:title')}</Link>
    {draft && <OpenCodeEditor connection={draft} existing={editing} onClose={() => setDraft(null)} onSaved={items => { setConnections(items); setRevision(value => value + 1); }} />}
  </section>;
}

export function ModelsPage() {
  const { t, i18n } = useTranslation(['models', 'connectionsUx', 'common', 'apps']);
  const { apps, providers } = useCatalog();
  const [params, setParams] = useSearchParams();
  const lang = contentLanguage(i18n.language);
  const selected = params.get('provider') ?? '';
  const selectedConnection = params.get('connection') ?? '';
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
  const [installing, setInstalling] = useState<{ connection: ProviderConnection; appId: 'opencode' | 'chatgpt' | 'claude-code' } | null>(null);
  const [snapshots, setSnapshots] = useState<Record<string, ModelList>>({});
  const [lookupRevisions, setLookupRevisions] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<Record<string, ApiTestReport>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState('');
  const operation = useRef(false);
  const listHeadingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const lastConnection = useRef<string | null>(null);
  const wasShowingDetail = useRef(false);
  const selectProvider = (id: string, connectionId?: string) => {
    setNoteEditing(false);
    setMessage('');
    setReports({});
    setParams(previous => {
      const next = new URLSearchParams(previous);
      next.delete('provider');
      next.delete('connection');
      if (id) next.set('provider', id);
      if (connectionId) next.set('connection', connectionId);
      return next;
    }, { replace: !id });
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
  const providerRow = rows.find(item => item.id === selected);
  const activeConnection = selectedConnection
    ? providerRow?.connections.find(connection => connection.id === selectedConnection)
    : providerRow?.connections[0];
  const row = selectedConnection && !activeConnection ? undefined : providerRow;
  const provider = row?.provider;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailId = useId();
  useEffect(() => {
    if (loading) return;
    if (row) {
      lastConnection.current = activeConnection?.id ?? null;
      wasShowingDetail.current = true;
      const frame = requestAnimationFrame(() => headingRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
    if (wasShowingDetail.current) {
      wasShowingDetail.current = false;
      const frame = requestAnimationFrame(() => {
        const previousEntry = Array.from(listRef.current?.querySelectorAll('button') ?? [])
          .find(button => button.dataset.connection === lastConnection.current);
        (previousEntry ?? listHeadingRef.current)?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [row?.id, activeConnection?.id, loading]);

  const startNew = (providerId?: string) => {
    const preset = PRESETS.find(item => item.providerId === providerId) ?? CUSTOM_PRESET;
    setAdding(false);
    setEditing(false);
    setError(null);
    setDraft({ ...makeConnection(preset), modelId: '' });
  };
  const act = async (fn: () => Promise<void>) => { if (operation.current) return; operation.current = true; setBusy(true); setError(null); setMessage(''); try { await fn(); } catch (cause) { setError(cause); } finally { operation.current = false; setBusy(false); } };
  const savedRows = rows.filter(item => item.connections.length > 0);
  const suggested = rows.filter(item => item.provider && PRESETS.some(preset => catalogId(preset.providerId) === item.id));
  const keyStatus = (connection: ProviderConnection) => t(
    PRESETS.find(preset => preset.providerId === connection.providerId)?.requiresKey === false
      ? 'connectionsUx:noKeyNeeded' : connection.hasKey ? 'models:keyStored' : 'models:keyMissing',
  );
  const connection = activeConnection;
  const creating = adding || Boolean(draft && !editing);
  const officialModelList = connection?.providerId === WORKERS_AI ? provider?.modelsDocUrl : undefined;
  const compatibility = provider ? apps.flatMap(app => {
    const status = provider.supportedApps[app.id];
    return status && status !== 'unknown' ? [{ app, status }] : [];
  }) : [];

  return <div className="api-notebook">
    <PageHeader title={t('models:title')} titleAside={<Tooltip text={t('models:customAppSetupHint')} />}
      actions={<Button ref={addButtonRef} variant="primary" aria-haspopup="dialog" disabled={loading} onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" />{t('models:addConnection')}</Button>} />
    {error != null && !deleting && !testing && !installing && <ErrorNotice error={error} onRetry={() => void reload()} />}
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {loading ? <p role="status">{t('common:loading')}</p> : <>
      <div className="api-notebook-layout" hidden={creating} data-detail={Boolean(row)} data-empty={!connections.length && !row}>
        <section ref={listRef} className="api-notebook-list" aria-labelledby="saved-connections-title" data-testid="saved-connections">
          <div className="api-notebook-list-heading">
            <h2 ref={listHeadingRef} tabIndex={-1} id="saved-connections-title">{t('models:savedConnections')}</h2>
            <span className="api-notebook-count">{new Intl.NumberFormat(i18n.language).format(connections.length)}</span>
          </div>
          {savedRows.length ? <ul className="api-notebook-entries">
            {savedRows.flatMap(item => item.connections.map(entry => <li key={entry.id} data-testid={`connection-row-${entry.id}`}>
              <button type="button" className="api-notebook-entry" aria-pressed={connection?.id === entry.id}
                data-connection={entry.id} onClick={() => selectProvider(item.id, entry.id)}>
                <ProviderLogo id={item.provider?.logo ?? item.id} name={item.name} />
                <span className="api-notebook-entry-content">
                  <strong dir={textDirection(entry.name)}>{entry.name}</strong>
                  <span dir="ltr" className="api-notebook-host">{origin(entry.baseUrl) ?? entry.baseUrl}</span>
                  <span className="api-notebook-key-state">{keyStatus(entry)}</span>
                </span>
              </button>
            </li>))}
          </ul> : <p className="api-notebook-list-empty">{t('models:noConnections')}</p>}
        </section>

        {row ? <section className="model-workspace-detail api-notebook-detail" aria-labelledby={detailId}>
          <div className="api-notebook-detail-nav">
            <Button size="sm" variant="ghost" onClick={() => selectProvider('')}><List size={16} aria-hidden="true" />{t('models:notebookBack')}</Button>
          </div>
          <div className="api-notebook-detail-heading">
            <div className="model-detail-head">
              <ProviderLogo id={provider?.logo ?? row.id} name={row.name} />
              <div className="min-w-0">
                <h2 id={detailId} ref={headingRef} tabIndex={-1} dir={textDirection(connection?.name ?? row.name)}>{connection?.name ?? row.name}</h2>
                {connection && <p className="api-notebook-caption"><bdi>{provider?.name ?? PRESETS.find(preset => preset.providerId === connection.providerId)?.name ?? connection.providerId}</bdi><span>{keyStatus(connection)}</span></p>}
              </div>
            </div>
            {provider && <Button size="sm" variant="ghost" onClick={() => void act(async () => { await openUrl(provider.keyUrl ?? provider.officialUrl); })}>
              <ExternalLink size={15} aria-hidden="true" />{t(provider.requiresApiKey ? 'models:openKeyPortal' : 'models:openProvider')}
            </Button>}
          </div>
          {!connection && provider && <p className="text-sm text-muted" dir={textDirection(contentText(provider.notes, lang))}>{contentText(provider.notes, lang)}</p>}

          {connection && <div className="api-notebook-record" key={connection.id} data-testid={`connection-${connection.id}`}>
            <dl className="api-notebook-fields-list">
              <div><dt>{t('models:baseUrl')}</dt><dd><code dir="ltr">{connection.baseUrl}</code><CopyButton iconOnly text={connection.baseUrl} label={t('models:copyConnectionUrl')} /></dd></div>
              <div><dt>{t('models:modelId')}</dt><dd>{connection.modelId
                ? <><code dir="ltr">{connection.modelId}</code><CopyButton iconOnly text={connection.modelId} label={t('models:copyModelId')} /></>
                : <span className="text-muted">{t('models:noModelSelected')}</span>}</dd></div>
              <div><dt>{t('models:apiKey')}</dt><dd>{connection.hasKey
                ? <><code dir="ltr" aria-label={t('models:keyStored')}>••••••••••••</code><Button size="sm" variant="ghost" aria-label={t('models:copyConnectionKey')} onClick={() => void act(async () => { await ipc.providerConnectionCopyKey(connection.id); setMessage(t('common:copied')); })}><Copy size={16} aria-hidden="true" /></Button></>
                : <span className="text-muted">{keyStatus(connection)}</span>}</dd></div>
            </dl>
            <div className="api-notebook-actions">
              <Button size="sm" disabled={busy || !connection.modelId.trim()} title={!connection.modelId.trim() ? t('models:testNeedsModel') : undefined} onClick={() => { setError(null); setTesting(connection); }}><Zap size={16} aria-hidden="true" />{t('models:testConnection')}</Button>
              <Button size="sm" onClick={() => { setEditing(true); setDraft({ ...connection }); }}>{t('common:edit')}</Button>
            </div>
            {reports[connection.id] && <ConnectionReport report={reports[connection.id]!} />}

            {officialModelList ? <Button size="sm" disabled={busy} onClick={() => void act(async () => { await openUrl(officialModelList); })}>
                <ExternalLink size={15} aria-hidden="true" />{t('models:openOfficialModels')}
              </Button> : connection.providerId !== WORKERS_AI && <ModelLookup key={lookupRevisions[connection.id] ?? 0}
                initial={snapshots[connection.id]} load={() => ipc.providerConnectionModels(connection.id)} />}
            <Disclosure title={t('models:notebookModelsAndApps')} className="api-notebook-disclosure">
              <div className="api-notebook-actions">
                <Button size="sm" onClick={() => { setError(null); setInstalling({ connection, appId: 'opencode' }); }}>{t('models:manageOpenCode')}</Button>
                <Button size="sm" onClick={() => { setError(null); setInstalling({ connection, appId: 'chatgpt' }); }}>{t('models:manageCodex')}</Button>
                <Button size="sm" onClick={() => { setError(null); setInstalling({ connection, appId: 'claude-code' }); }}>{t('models:manageClaude')}</Button>
              </div>
              {connection.modelId && <details>
                <summary className="cursor-pointer text-sm font-medium">{t('models:whereToUse')}</summary>
                <p className="mt-2 text-sm text-muted">{t('models:manualSetup', { provider: provider?.name ?? connection.providerId, model: connection.modelId })}</p>
                <ul className="mt-2 space-y-2 text-sm">{compatibility.length ? compatibility.map(({ app, status }) => <li key={app.id}><Link className="vh-link" to={`/app/${app.id}`}>{app.name}</Link> · {t(`models:compatibilityStatus.${status}`)}</li>) : <li className="text-muted">{t('models:noVerifiedTools')}</li>}</ul>
              </details>}
            </Disclosure>
          </div>}

          <Disclosure key={row.id} title={t('models:note')} className="api-notebook-disclosure" onToggle={open => { if (!open) setNoteEditing(false); }}>
            {noteEditing ? <>
              <textarea aria-label={t('models:note')} className="vh-input w-full" rows={4} dir={textDirection(noteDraft)} value={noteDraft} onChange={event => setNoteDraft(event.target.value)} />
              <div className="api-notebook-actions"><Button size="sm" onClick={() => setNoteEditing(false)}>{t('common:cancel')}</Button><Button size="sm" variant="primary" loading={busy} onClick={() => void act(async () => { setNotes(await ipc.providerNoteSave(row.id, noteDraft)); setNoteEditing(false); })}>{t('common:save')}</Button></div>
            </> : <>
              <p className="api-notebook-note" dir={textDirection(notes[row.id] || t('models:noNote'))}>{notes[row.id] || t('models:noNote')}</p>
              <Button size="sm" onClick={() => { setNoteDraft(notes[row.id] ?? ''); setNoteEditing(true); }}>{t('common:edit')}</Button>
            </>}
          </Disclosure>
          {connection && <div className="api-notebook-delete">
            <Button size="sm" variant="ghost" aria-label={t('connectionsUx:deleteConnectionNamed', { name: connection.name })} onClick={() => { setError(null); setDeleting(connection); }}><Trash2 size={16} aria-hidden="true" />{t('common:delete')}</Button>
          </div>}
        </section> : connections.length > 0 && <p className="api-notebook-prompt">{t('models:notebookSelectConnection')}</p>}
      </div>
      <Link className="vh-link api-notebook-app-link" hidden={creating} to="/app/opencode?tab=api">{t('models:openCodeOpenTab')}</Link>
    </>}
    {adding && <Modal open compact title={t('models:suggestedProviders')} onClose={() => setAdding(false)}>
      <ul className="model-workspace-list" data-testid="provider-list">
        {suggested.map(item => <li key={item.id}>
          <button type="button" className="model-provider-row" data-testid={`provider-${item.id}`} onClick={() => startNew(PRESETS.find(preset => catalogId(preset.providerId) === item.id)?.providerId)}>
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
      <div className="mt-4"><Button onClick={() => startNew()}>{t('models:customAppSetupAction')}</Button></div>
    </Modal>}
    {draft && <ConnectionEditor key={draft.id} connection={draft} existing={editing} otherNames={connections.filter(item => item.id !== draft.id).map(item => item.name.trim())} onClose={() => { setDraft(null); if (!editing) addButtonRef.current?.focus(); }} onSaved={(saved, lookupChanged) => {
      setConnections(saved);
      setAdding(false);
      const savedConnection = saved.find(item => item.id === draft.id);
      if (savedConnection) selectProvider(savedConnection.providerId === 'custom' ? `custom:${savedConnection.baseUrl.replace(/\/$/, '')}` : catalogId(savedConnection.providerId), savedConnection.id);
      if (lookupChanged) {
        setSnapshots(({ [draft.id]: _, ...remaining }) => remaining);
        setLookupRevisions(current => ({ ...current, [draft.id]: (current[draft.id] ?? 0) + 1 }));
      }
      setReports({});
      setMessage(t('connectionsUx:connectionSaved'));
    }} />}
    <Modal open={!!deleting} title={t('connectionsUx:deleteConnection')} onClose={() => setDeleting(null)} busy={busy}><p className="text-sm leading-7">{t('connectionsUx:deleteConnectionHint', { name: deleting?.name })}</p>{error != null && <ErrorNotice error={error} />}<div className="mt-5 flex justify-end gap-2"><Button disabled={busy} onClick={() => setDeleting(null)}>{t('common:cancel')}</Button><Button variant="danger" loading={busy} onClick={() => void act(async () => { if (!deleting) return; setConnections(await ipc.providerConnectionDelete(deleting.id)); if (connection?.id === deleting.id) selectProvider(''); setReports((current) => { const next = { ...current }; delete next[deleting.id]; return next; }); setDeleting(null); setMessage(t('connectionsUx:connectionDeleted')); })}>{t('common:delete')}</Button></div></Modal>
    <Modal open={!!testing} title={t('models:testConnection')} onClose={() => setTesting(null)} busy={busy}><p className="text-sm leading-7">{t('models:testConsent')}</p>{error != null && <ErrorNotice error={error} />}<div className="mt-5 flex justify-end gap-2"><Button disabled={busy} onClick={() => setTesting(null)}>{t('common:cancel')}</Button><Button variant="primary" loading={busy} onClick={() => void act(async () => { if (!testing) return; const report = await ipc.providerConnectionTest(testing.id); setReports((current) => ({ ...current, [testing.id]: report })); setTesting(null); })}>{t('common:confirm')}</Button></div></Modal>
    {installing && (installing.appId === 'claude-code' ? <ClaudeConnectionModal connection={installing.connection} onClose={() => setInstalling(null)} /> : <InstallOnAppModal connection={installing.connection} appId={installing.appId} onClose={() => setInstalling(null)} />)}
  </div>;
}
