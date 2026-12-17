import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, RefreshCw } from 'lucide-react';
import { normalizeSearch } from '@core';
import { useToolContext } from '@/app/tool-context';
import { useCatalog } from '@/lib/catalog';
import { AppLogo } from '@/components/AppLogo';
import { CatalogRow } from '@/components/CatalogRow';
import { InstalledAppCard } from '@/components/InstalledAppCard';
import { RunTerminalButton } from '@/components/RunTerminalButton';
import { HELPER_CATEGORIES, HelperCatalogGuide, ToolCards, useToolchainStatus } from '@/components/ToolCards';
import { InventoryList, InventoryRow } from '@/components/Inventory';
import { Tooltip } from '@/components/Tooltip';
import { Button, EmptyState, ErrorNotice, Input, PageHeader, Spinner } from '@/components/ui';
import { ipc, type AccountsSnapshot } from '@/services/ipc';

function useCodexInventoryAccounts() {
  const { t } = useTranslation('accounts');
  const [data, setData] = useState<AccountsSnapshot | null>(null);
  useEffect(() => {
    let active = true;
    const read = () => { if (document.visibilityState === 'visible') void ipc.codexAccounts('list').then(value => { if (active) setData(value); }).catch(() => { if (active) setData(null); }); };
    read();
    const timer = setInterval(read, 15000);
    document.addEventListener('visibilitychange', read);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', read); };
  }, []);
  const control = <Link className="vh-button vh-button-secondary vh-account-button" to="/accounts">{t('manageAccounts')}</Link>;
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
  const [params, setParams] = useSearchParams();
  const categories = HELPER_CATEGORIES;
  const category = categories.find(item => item === params.get('category'));
  const selectedTool = params.get('tool');
  return <div className="vh-workspace vh-inventory-page">
    <PageHeader title={t('inventory.helpers')} />
    {selectedTool ? <><Button size="sm" onClick={() => setParams(category ? { category } : {})}>{t('helperBack')}</Button><HelperCatalogGuide id={selectedTool} /></> : <>
    <nav className="vh-helper-categories" aria-label={t('helperCategories')}>
      <button type="button" aria-pressed={!category} onClick={() => setParams({})}>{t('inventory.all')}</button>
      {categories.map(item => <button key={item} type="button" aria-pressed={category === item} onClick={() => setParams({ category: item })}>{t(`helperCategory.${item}`)}</button>)}
    </nav>
    <section aria-label={t('inventory.helpers')}>
      {(category ? [category] : categories).map(item => <section key={item} className="mb-6" aria-label={t(`helperCategory.${item}`)}><h2 className="mb-3 font-bold">{t(`helperCategory.${item}`)}</h2><ToolCards status={status} category={item} /></section>)}
    </section>
    </>}
  </div>;
}

export function HomePage({ terminal = false }: { terminal?: boolean }) {
  const { t, i18n } = useTranslation(['ux', 'tools', 'workbench']);
  const ctx = useToolContext();
  const catalog = useCatalog();
  const { cliReady, control } = useCodexInventoryAccounts();
  const [order, setOrder] = useState(readOrder);
  const [query, setQuery] = useState('');
  const [columns, setColumns] = useState(1);
  const inventoryRef = useRef<HTMLElement>(null);
  const drag = useRef<{ id: string; pointer: number; x: number; y: number; timer: ReturnType<typeof setTimeout>; active: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const view = VIEWS.find(value => value === params.get('view')) ?? 'installed';
  const installed = new Map(ctx.apps.filter(app => app.installed).map(app => [app.id, app]));
  const apps = catalog.apps.filter(app => (app.kind === 'cli_agent') === terminal);
  const ready = apps.filter(app => installed.has(app.id));
  const available = ctx.detectionFailed ? [] : apps.filter(app => !installed.has(app.id));
  const needle = normalizeSearch(query).trim();
  const displayed = (view === 'installed' ? ready : available).filter(app =>
    !needle || normalizeSearch(`${app.name} ${app.id}`).includes(needle),
  ).sort((a, b) => {
    const ai = order.indexOf(a.id), bi = order.indexOf(b.id);
    return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
  });
  const showCodex = terminal && (view === 'installed' ? cliReady !== false : cliReady === false) &&
    (!needle || normalizeSearch('Codex CLI').includes(needle));
  useEffect(() => {
    const cancelPending = () => {
      if (!drag.current) return;
      clearTimeout(drag.current.timer);
      drag.current = null;
      setDragging(null);
      setDropTarget(null);
      suppressClick.current = false;
    };
    window.addEventListener('pointerup', cancelPending);
    window.addEventListener('pointercancel', cancelPending);
    return () => { window.removeEventListener('pointerup', cancelPending); window.removeEventListener('pointercancel', cancelPending); if (drag.current) clearTimeout(drag.current.timer); };
  }, []);
  useEffect(() => {
    const section = inventoryRef.current;
    const grid = section?.querySelector<HTMLElement>('.vh-inventory-cards');
    if (!grid) { setColumns(1); return; }
    const updateColumns = () => {
      const tracks = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(track => Number.parseFloat(track) > 0);
      setColumns(Math.max(1, tracks.length));
    };
    const observer = new ResizeObserver(updateColumns);
    observer.observe(grid);
    updateColumns();
    return () => observer.disconnect();
  }, [terminal, view, displayed.length]);
  const move = (id: string, delta: number) => {
    const from = displayed.findIndex(app => app.id === id);
    const other = displayed[from + delta];
    if (!other) return;
    const all = [...order, ...apps.map(app => app.id).filter(key => !order.includes(key))];
    const a = all.indexOf(id), b = all.indexOf(other.id);
    all[a] = other.id;
    all[b] = id;
    setOrder(all);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(all)); } catch { /* order remains available this session */ }
  };
  const setView = (next: string) => setParams(current => {
    const query = new URLSearchParams(current);
    if (next === 'installed') query.delete('view'); else query.set('view', next);
    return query;
  });

  return <div className="vh-workspace vh-inventory-page">
    <PageHeader title={t(terminal ? 'tools:libraryTitle' : 'workspace')} actions={<>
      <div className="vh-choice-group" role="group" aria-label={t('tools:installationFilter')}>
        {VIEWS.map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{t(value)}</button>)}
      </div>
      <Button size="sm" variant="ghost" loading={ctx.loading} onClick={() => void ctx.refresh()} aria-label={t('refresh')} title={t('refresh')}><RefreshCw size={16} aria-hidden="true" /></Button>
    </>} />
    {ctx.errors.length > 0 && <ErrorNotice error={ctx.errors.join('\n')} message={ctx.detectionFailed ? undefined : t('partial')} showDetails onRetry={() => void ctx.refresh()} />}
    {!terminal && !ctx.loading && !ctx.detectionFailed && ctx.errors.length === 0 && <div className="vh-inventory-summary">
      <h2>{t('workbench:installedCount', { count: ready.length, formattedCount: new Intl.NumberFormat(i18n.language).format(ready.length) })}</h2>
      <Tooltip text={t('launchNote')} />
    </div>}
    <div className="vh-inventory-search">
      <Input type="text" dir={i18n.dir()} value={query} onChange={event => setQuery(event.target.value)}
        aria-label={t('tools:searchInventory')} placeholder={t('tools:searchInventory')} />
    </div>
    {!terminal && displayed.length > 1 && <p className="vh-reorder-hint">{t('tools:reorderShort')}</p>}
    <section ref={inventoryRef} id={terminal ? 'inventory-cli' : 'inventory-desktop'} aria-label={t(terminal ? 'tools:inventory.cli' : 'tools:inventory.desktop')}
      data-dragging={dragging ?? undefined}
      onDragStart={event => { if (!terminal) event.preventDefault(); }}
      onPointerDown={event => {
        if (terminal || event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button, summary, input, select, textarea')) return;
        const card = event.target.closest<HTMLElement>('[data-app-id]');
        if (!card?.dataset.appId) return;
        if (drag.current) clearTimeout(drag.current.timer);
        const section = event.currentTarget;
        const state = { id: card.dataset.appId, pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false, timer: setTimeout(() => {
          state.active = true;
          suppressClick.current = true;
          setDragging(state.id);
          section.setPointerCapture(state.pointer);
        }, 350) };
        drag.current = state;
      }}
      onPointerMove={event => {
        const state = drag.current;
        if (state && !state.active && Math.hypot(event.clientX - state.x, event.clientY - state.y) > 8) { clearTimeout(state.timer); drag.current = null; }
        else if (state?.active) setDropTarget(document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-app-id]')?.dataset.appId ?? null);
      }}
      onPointerUp={event => {
        const state = drag.current;
        if (!state || state.pointer !== event.pointerId) return;
        clearTimeout(state.timer);
        if (state.active) {
          const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-app-id]')?.dataset.appId;
          const from = displayed.findIndex(app => app.id === state.id);
          const to = displayed.findIndex(app => app.id === target);
          if (to >= 0) move(state.id, to - from);
          setDragging(null);
          setDropTarget(null);
          setTimeout(() => { suppressClick.current = false; }, 0);
        }
        drag.current = null;
      }}
      onPointerCancel={() => { if (drag.current) clearTimeout(drag.current.timer); drag.current = null; setDragging(null); setDropTarget(null); suppressClick.current = false; }}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}
      onKeyDown={event => {
        if (!event.altKey || !(event.target instanceof HTMLElement) || !event.target.dataset.appId) return;
        const id = event.target.dataset.appId;
        const index = displayed.findIndex(app => app.id === id);
        const horizontal = i18n.dir() === 'rtl' ? -1 : 1;
        const delta = event.key === 'ArrowUp' ? -columns : event.key === 'ArrowDown' ? columns : event.key === 'ArrowLeft' ? -horizontal : event.key === 'ArrowRight' ? horizontal : 0;
        if (!delta) return;
        event.preventDefault();
        const target = index + delta;
        if (target < 0 || target >= displayed.length || ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && Math.floor(index / columns) !== Math.floor(target / columns))) return;
        move(id, delta);
      }}>
      {ctx.loading && !ready.length && !showCodex ? <Spinner /> : displayed.length || showCodex ? <InventoryList cards>
        {showCodex && <InventoryRow data-testid="tool-codex-cli" actions={<>
          {cliReady === false
            ? <Link className="vh-button vh-button-secondary" to="/guides/chatgpt">{t('tools:installationGuide')}</Link>
            : <RunTerminalButton command="codex" projectTitle="Codex" />}
          {control}
        </>}>
          <Link className="vh-app-identity" to="/guides/chatgpt"><AppLogo appId="codex" name="Codex" size={32} cli /><h2><bdi>Codex CLI</bdi>{cliReady === undefined && <span className="vh-inventory-status">{t('unknown')}</span>}</h2></Link>
          {cliReady === false && <p className="vh-app-summary">{t('tools:codexCliDescription')}</p>}
        </InventoryRow>}
        {displayed.map((app, index) => {
          const tool = installed.get(app.id);
          const account = app.id === 'chatgpt' ? control : undefined;
          const horizontal = i18n.dir() === 'rtl' ? -1 : 1;
          const directions = [
            { key: 'moveUp', delta: -columns, Icon: ChevronUp },
            { key: 'moveLeft', delta: -horizontal, Icon: ChevronLeft },
            { key: 'moveRight', delta: horizontal, Icon: ChevronRight },
            { key: 'moveDown', delta: columns, Icon: ChevronDown },
          ] as const;
          const orderControls = !terminal && <div className="vh-inventory-order" aria-label={t('tools:reorderApp', { name: app.name })}>
            {directions.map(({ key, delta, Icon }) => {
              const target = index + delta;
              const sameRow = key === 'moveLeft' || key === 'moveRight';
              return <Button key={key} size="sm" variant="ghost" disabled={target < 0 || target >= displayed.length || (sameRow && Math.floor(index / columns) !== Math.floor(target / columns))} aria-label={t(`tools:${key}`, { name: app.name })} title={t(`tools:${key}`, { name: app.name })} onClick={event => { const card = event.currentTarget.closest<HTMLElement>('[data-app-id]'); move(app.id, delta); event.currentTarget.closest('details')!.open = false; requestAnimationFrame(() => card?.focus()); }}><Icon size={16} aria-hidden="true" /></Button>;
            })}
          </div>;
          const sortState = dragging === app.id ? 'dragging' : dropTarget === app.id ? 'target' : undefined;
          return tool
            ? <InstalledAppCard key={app.id} app={app} tool={tool} account={account} reorderable={!terminal} orderControls={orderControls} sortState={sortState} />
            : <CatalogRow key={app.id} app={app} unknown={ctx.loading} account={account} reorderable={!terminal} orderControls={orderControls} sortState={sortState} />;
        })}
      </InventoryList> : <EmptyState title={t(ctx.detectionFailed ? 'apps:installedUnknown' : needle ? 'noResults' : view === 'installed' ? 'noInstalled' : 'noResults')}
        sub={needle && !ctx.detectionFailed ? t('trySearch') : undefined}
        action={!ctx.detectionFailed ? <Button onClick={() => needle ? setQuery('') : setView(view === 'installed' ? 'available' : 'installed')}>{t(needle ? 'clearSearch' : view === 'installed' ? 'tools:viewAvailable' : 'tools:viewInstalled')}</Button> : undefined} />}
    </section>
  </div>;
}
