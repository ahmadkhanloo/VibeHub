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
import { Trash2 } from 'lucide-react';
import { Button, ErrorNotice, Modal } from './ui';
import { ipc } from '@/services/ipc';

export function InstalledAppCard({ app, tool, account, orderControls }: { app: AppManifest; tool: DetectedApp; account?: ReactNode; orderControls?: ReactNode }) {
  const { t } = useTranslation(['ux', 'tools', 'common']);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeError, setRemoveError] = useState<unknown>(null);
  const ctx = useToolContext();
  const { id, name } = app;
  const phase = ctx.busy['app:' + id] ? 'starting' : ctx.states[id]?.phase ?? 'unknown';
  const status = ({ running: 'running', starting: 'checking', failed: 'launchError', idle: null, unknown: null } as const)[phase];

  return <InventoryRow id={`tool-${id}`} data-phase={phase} data-testid={`app-tile-${id}`} orderControls={orderControls} status={t(status ?? 'installed')} installed actions={<>
    <LaunchControls id={id} name={name} compact runCliInTerminal={app.kind === 'cli_agent'} />
    {account}
    {app.kind !== 'cli_agent' && <>
      <Button className="vh-inventory-remove" size="sm" variant="ghost" aria-label={t('tools:removeApp', { name })} title={t('tools:removeApp', { name })} onClick={() => { setRemoveError(null); setRemoveOpen(true); }}><Trash2 size={16} aria-hidden="true" /></Button>
      <Modal open={removeOpen} title={t('tools:removeApp', { name })} onClose={() => setRemoveOpen(false)}>
        <p>{t('tools:removeAppHint', { name })}</p>
        {removeError != null && <ErrorNotice error={removeError} />}
        <Button variant="primary" onClick={() => void ipc.openInstalledApps().then(() => setRemoveOpen(false)).catch(setRemoveError)}>{t('tools:openWindowsApps')}</Button>
        <Button onClick={() => setRemoveOpen(false)}>{t('common:cancel')}</Button>
      </Modal>
    </>}
  </>}>
    <Link className="vh-app-identity" to={`/app/${id}`} aria-label={t('prepare') + ' ' + name} title={tool.version ? name + ' · ' + tool.version : name}>
      <AppLogo appId={id} name={name} size={32} cli={app.kind === 'cli_agent'} />
      <div className="vh-app-name">
        <h2><bdi>{name}</bdi></h2>
        {tool.version && <span className="vh-app-version"><bdi>{tool.version}</bdi></span>}
      </div>
    </Link>
    <AppSummary appId={id} />
  </InventoryRow>;
}
