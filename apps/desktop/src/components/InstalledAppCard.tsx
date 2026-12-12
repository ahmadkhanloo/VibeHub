import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AppManifest, DetectedApp } from '@core';
import { useToolContext } from '@/app/tool-context';
import { AppLogo } from './AppLogo';
import { AppSummary } from './AppSummary';
import { LaunchControls } from './LaunchControls';
import { InventoryRow } from './Inventory';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Ellipsis, Trash2 } from 'lucide-react';
import { Button, ErrorNotice, Modal } from './ui';
import { ipc } from '@/services/ipc';

export function InstalledAppCard({ app, tool, account, reorderable = false, orderControls, sortState }: { app: AppManifest; tool: DetectedApp; account?: ReactNode; reorderable?: boolean; orderControls?: ReactNode; sortState?: string }) {
  const { t } = useTranslation(['ux', 'tools', 'common']);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeError, setRemoveError] = useState<unknown>(null);
  const ctx = useToolContext();
  const { id, name } = app;
  const phase = ctx.busy['app:' + id] ? 'starting' : ctx.states[id]?.phase ?? 'unknown';
  const status = ({ running: 'running', starting: 'checking', failed: 'launchError', idle: null, unknown: null } as const)[phase];

  return <InventoryRow id={`tool-${id}`} className="vh-installed-tile" data-phase={phase} data-testid={`app-tile-${id}`} data-sort-state={sortState} data-app-id={reorderable ? id : undefined} tabIndex={reorderable ? 0 : undefined} title={reorderable ? t('tools:reorderHint', { name }) : undefined} aria-label={reorderable ? t('tools:reorderHint', { name }) : undefined} aria-keyshortcuts={reorderable ? 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight' : undefined} orderControls={<>{app.kind !== 'cli_agent' && <details className="vh-inventory-menu vh-inventory-more" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }} onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}>
    <summary title={t('tools:moreAppActions', { name })} aria-label={t('tools:moreAppActions', { name })}><Ellipsis size={17} aria-hidden="true" /></summary>
    <div className="vh-inventory-menu-panel">{orderControls}<Button className="vh-inventory-remove" size="sm" variant="ghost" onClick={event => { event.currentTarget.closest('details')!.open = false; setRemoveError(null); setRemoveOpen(true); }}><Trash2 size={16} aria-hidden="true" />{t('tools:removeApp', { name })}</Button></div>
  </details>}</>} actions={<>
    <LaunchControls id={id} name={name} compact runCliInTerminal={app.kind === 'cli_agent'} />
    {account}
    {app.kind !== 'cli_agent' && <>
      <Modal open={removeOpen} title={t('tools:removeApp', { name })} onClose={() => setRemoveOpen(false)}>
        <p>{t('tools:removeAppHint', { name })}</p>
        {removeError != null && <ErrorNotice error={removeError} />}
        <Button variant="primary" onClick={() => void ipc.openInstalledApps().then(() => setRemoveOpen(false)).catch(setRemoveError)}>{t('tools:openWindowsApps')}</Button>
        <Button onClick={() => setRemoveOpen(false)}>{t('common:cancel')}</Button>
      </Modal>
    </>}
  </>}>
    <Link className="vh-app-identity" to={`/app/${id}`} aria-label={t('prepare') + ' ' + name} title={tool.version ? name + ' · ' + tool.version : name}>
      <AppLogo appId={id} name={name} size={reorderable ? 48 : 32} cli={app.kind === 'cli_agent'} />
      <div className="vh-app-name">
        <h2><bdi>{name}</bdi>{status && <span className="vh-inventory-status" role="status">{t(status)}</span>}</h2>
        {tool.version && <span className="vh-app-version"><bdi>{tool.version}</bdi></span>}
      </div>
    </Link>
    <AppSummary appId={id} />
  </InventoryRow>;
}
