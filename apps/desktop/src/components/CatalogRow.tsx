import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AppManifest } from '@core';
import { AppLogo } from './AppLogo';
import { InventoryRow } from './Inventory';
import { InstallCommand, appInstallCommand } from './InstallCommand';
import type { ReactNode } from 'react';

export function CatalogRow({ app, unknown = false, account, orderControls }: { app: AppManifest; unknown?: boolean; account?: ReactNode; orderControls?: ReactNode }) {
  const { t, i18n } = useTranslation(['ux', 'tools']);
  const summary = app.summary[i18n.language.startsWith('fa') ? 'fa' : 'en'];
  const path = `/app/${app.id}`;
  const command = appInstallCommand(app);
  return <InventoryRow className="vh-catalog-tile" orderControls={orderControls} status={t(unknown ? 'unknown' : 'available')} actions={<>
    <Link className="vh-button vh-button-secondary" to={path + '?tab=guide'}>{t('tools:installationGuide')}</Link>
    {account}
  </>} extra={command && <InstallCommand command={command} />}>
    <Link className="vh-app-identity" to={path}><AppLogo appId={app.id} name={app.name} size={32} cli={app.kind === 'cli_agent'} /><h2><bdi>{app.name}</bdi></h2></Link>
    <p className="vh-app-summary" title={summary}>{t('appSummary.' + app.id, { defaultValue: summary })}</p>
  </InventoryRow>;
}
