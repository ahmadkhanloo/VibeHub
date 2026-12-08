import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { useToolContext } from '@/app/tool-context';
import { useCatalog } from '@/lib/catalog';
import { AppLogo } from '@/components/AppLogo';
import { CatalogRow } from '@/components/CatalogRow';
import { InstalledAppCard } from '@/components/InstalledAppCard';
import { RunTerminalButton, ShowTerminalCommandsButton } from '@/components/RunTerminalButton';
import { ToolCards, useToolchainStatus } from '@/components/ToolCards';
import { InventoryList, InventoryRow } from '@/components/Inventory';
import { Button, EmptyState, ErrorNotice, Modal, PageHeader, Spinner } from '@/components/ui';
import { ipc, type AccountsSnapshot } from '@/services/ipc';

function useCodexInventoryAccounts() {
  const { t, i18n } = useTranslation(['accounts', 'common']);
  const [data, setData] = useState<AccountsSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const flight = useRef(false);
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    const read = () => { if (document.visibilityState === 'visible' && !flight.current) { const current = revision.current; void ipc.codexAccounts('list').then(value => { if (active && current === revision.current) { setData(value); setError(null); } }).catch(() => { if (active && current === revision.current) setError('readFailed'); }); } };
    read();
    const timer = setInterval(read, 15000);
    document.addEventListener('visibilitychange', read);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', read); };
  }, []);
  const switchAccount = async (id: string, confirmRestart = false) => {
    if (flight.current) return;
    flight.current = true; revision.current++; setBusy(true); setError(null);
    try { setData(await ipc.codexAccounts('switch', { id, confirmRestart, language: i18n.language.startsWith('fa') ? 'fa' : 'en' })); }
    catch (cause) { setError(String(cause).match(/accounts:([a-zA-Z]+)/)?.[1] ?? 'requestFailed'); }
    finally { flight.current = false; setBusy(false); setConfirmId(null); }
  };
  const active = data?.accounts.find(account => account.id === data.activeId);
  const pending = data?.accounts.find(account => account.id === data.pendingId);
  const control = (data || error) && <div className="vh-quick-codex" role="group" aria-label={t('accounts:title')}>
    <div className="vh-quick-codex-actions">
      {data && (data.accounts.length > 0 ? <>
        <Link to="/accounts" aria-label={t('accounts:manageAccounts')} title={t('accounts:manageAccounts')}>
          <AppLogo appId="codex" name="Codex" size={24} />
        </Link>
        <label className="sr-only" htmlFor="home-codex-account">{t('accounts:switch')}</label>
        <select id="home-codex-account" className="vh-input" dir={i18n.dir()} value={active?.id ?? ''} disabled={busy || !data.cliReady} onChange={event => void switchAccount(event.target.value)}>
          {!active && <option value="" disabled>{t('accounts:noActive')}</option>}
          {data.accounts.map(account => <option key={account.id} value={account.id}>{account.name || account.email}</option>)}
        </select>
        <small className="text-muted">{t('accounts:savedCount', { total: new Intl.NumberFormat(i18n.language).format(data.accounts.length) })}</small>
      </> : <Link className="vh-link" to="/accounts">{t('accounts:manageAccounts')}</Link>)}
    </div>
    {data?.notice && <p className="vh-quick-codex-feedback" role="status">{t(`accounts:notices.${data.notice}`, { defaultValue: data.notice })}</p>}
    {pending && <Button className="vh-quick-codex-feedback" disabled={busy} onClick={() => setConfirmId(pending.id)}>{t('accounts:restartAndSwitch')}</Button>}
    {error && <p className="vh-quick-codex-feedback" role="alert">{t(`accounts:errors.${error}`, { defaultValue: t('accounts:errors.requestFailed') })}</p>}
    <Modal open={!!confirmId} title={t('accounts:restartAndSwitch')} onClose={() => setConfirmId(null)} busy={busy}>
      <p>{t('accounts:restartConfirm')}</p>
      <Button variant="primary" disabled={busy} onClick={() => confirmId && void switchAccount(confirmId, true)}>{t('accounts:confirm')}</Button>
      <Button disabled={busy} onClick={() => setConfirmId(null)}>{t('common:cancel')}</Button>
    </Modal>
  </div>;
  return { cliReady: data?.cliReady, control };
}

const VIEWS = ['installed', 'available'] as const;
const ORDER_KEY = 'vibehub.app-order.v1';
function readOrder(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : [];
  } catch { return []; }
}

export function HelperToolsPage() {
  const { t } = useTranslation('tools');
  const status = useToolchainStatus();
  return <div className="vh-workspace vh-inventory-page">
    <PageHeader title={t('inventory.helpers')} />
    <section aria-label={t('inventory.helpers')}>
      <ToolCards status={status} />
    </section>
  </div>;
}

export function HomePage({ terminal = false }: { terminal?: boolean }) {
  const { t } = useTranslation(['ux', 'tools']);
  const ctx = useToolContext();
  const catalog = useCatalog();
  const { cliReady, control } = useCodexInventoryAccounts();
  const [order, setOrder] = useState(readOrder);
  const [params, setParams] = useSearchParams();
  const view = VIEWS.find(value => value === params.get('view')) ?? (terminal ? 'all' : 'installed');
  const installed = new Map(ctx.apps.filter(app => app.installed).map(app => [app.id, app]));
  const apps = catalog.apps.filter(app => (app.kind === 'cli_agent') === terminal);
  const ready = apps.filter(app => installed.has(app.id));
  const available = ctx.detectionFailed ? [] : apps.filter(app => !installed.has(app.id));
  const displayed = (view === 'installed' ? ready : view === 'available' ? available : [...ready, ...available]).sort((a, b) => {
    const ai = order.indexOf(a.id), bi = order.indexOf(b.id);
    return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
  });
  const showCodex = terminal && (view === 'all' || (view === 'installed' ? cliReady === true : cliReady === false));
  const move = (id: string, delta: number) => {
    const from = displayed.findIndex(app => app.id === id);
    const other = displayed[from + delta];
    if (!other) return;
    const all = [...order.filter(key => apps.some(app => app.id === key)), ...apps.map(app => app.id).filter(key => !order.includes(key))];
    const a = all.indexOf(id), b = all.indexOf(other.id);
    all[a] = other.id;
    all[b] = id;
    setOrder(all);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(all)); } catch { /* order remains available this session */ }
  };
  const setView = (next: string) => setParams(current => {
    const query = new URLSearchParams(current);
    if (next === (terminal ? 'all' : 'installed')) query.delete('view'); else query.set('view', next);
    return query;
  });

  return <div className="vh-workspace vh-inventory-page">
    <PageHeader title={t(terminal ? 'tools:libraryTitle' : 'workspace')} actions={<>
      {terminal ? <label className="vh-inventory-filter">
        <span>{t('tools:installationFilter')}</span>
        <select className="vh-input" value={view} onChange={event => setView(event.target.value)}>
          {(['all', ...VIEWS] as const).map(value => <option key={value} value={value}>{t(value === 'all' ? 'tools:inventory.all' : value)}</option>)}
        </select>
      </label> : <div className="vh-choice-group" role="group" aria-label={t('tools:installationFilter')}>
        {VIEWS.map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{t(value)}</button>)}
      </div>}
      {terminal && <ShowTerminalCommandsButton />}
      <Button size="sm" variant="ghost" loading={ctx.loading} onClick={() => void ctx.refresh()} aria-label={t('refresh')} title={t('refresh')}><RefreshCw size={16} aria-hidden="true" /></Button>
    </>} />
    {ctx.errors.length > 0 && <ErrorNotice error={ctx.errors.join('\n')} message={ctx.detectionFailed ? undefined : t('partial')} onRetry={() => void ctx.refresh()} />}
    <section id={terminal ? 'inventory-cli' : 'inventory-desktop'} aria-label={t(terminal ? 'tools:inventory.cli' : 'tools:inventory.desktop')}>
      {ctx.loading && !ready.length && !showCodex ? <Spinner /> : displayed.length || showCodex ? <InventoryList>
        {showCodex && <InventoryRow data-testid="tool-codex-cli" status={t(cliReady === undefined ? 'unknown' : cliReady ? 'installed' : 'available')} installed={cliReady} actions={<>
          {cliReady === false
            ? <Link className="vh-button vh-button-secondary" to="/guides/chatgpt">{t('tools:installationGuide')}</Link>
            : <RunTerminalButton command="codex" projectTitle="Codex" />}
          {control}
        </>}>
          <Link className="vh-app-identity" to="/guides/chatgpt"><AppLogo appId="codex" name="Codex" size={32} cli /><h2 dir="ltr">Codex CLI</h2></Link>
        </InventoryRow>}
        {displayed.map((app, index) => {
          const tool = installed.get(app.id);
          const account = app.id === 'chatgpt' ? control : undefined;
          const orderControls = !terminal && <div className="vh-inventory-order">
            <Button variant="ghost" disabled={index === 0} onClick={() => move(app.id, -1)} aria-label={t('tools:moveUp', { name: app.name })} title={t('tools:moveUp', { name: app.name })}><ChevronUp size={14} aria-hidden="true" /></Button>
            <Button variant="ghost" disabled={index === displayed.length - 1} onClick={() => move(app.id, 1)} aria-label={t('tools:moveDown', { name: app.name })} title={t('tools:moveDown', { name: app.name })}><ChevronDown size={14} aria-hidden="true" /></Button>
          </div>;
          return tool
            ? <InstalledAppCard key={app.id} app={app} tool={tool} account={account} orderControls={orderControls} />
            : <CatalogRow key={app.id} app={app} unknown={ctx.loading} account={account} orderControls={orderControls} />;
        })}
      </InventoryList> : <EmptyState title={t(ctx.detectionFailed ? 'apps:installedUnknown' : view === 'installed' ? 'noInstalled' : 'noResults')}
        action={<Button onClick={() => setView(terminal ? 'all' : view === 'installed' ? 'available' : 'installed')}>{t(terminal ? 'tools:showAll' : view === 'installed' ? 'available' : 'installed')}</Button>} />}
    </section>
  </div>;
}
