import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AppManifest } from '@core';
import { AppLogo } from './AppLogo';
import { InventoryRow } from './Inventory';
import type { ReactNode } from 'react';
import { contentLanguage, contentText } from '@/lib/content-language';

export function CatalogRow({ app, unknown = false, account, orderControls }: { app: AppManifest; unknown?: boolean; account?: ReactNode; orderControls?: ReactNode }) {
  const { t, i18n } = useTranslation(['ux', 'tools']);
  const summary = contentText(app.summary, contentLanguage(i18n.language));
  const path = `/app/${app.id}`;
  return <InventoryRow className="vh-catalog-tile" orderControls={orderControls} actions={<>
    <Link className="vh-button vh-button-secondary" to={path + '?tab=guide'}>{t('tools:installationGuide')}</Link>
    {account}
  </>}>
    <Link className="vh-app-identity" to={path}><AppLogo appId={app.id} name={app.name} size={32} cli={app.kind === 'cli_agent'} /><h2><bdi>{app.name}</bdi>{unknown && <span className="vh-inventory-status" role="status">{t('unknown')}</span>}</h2></Link>
    <p className="vh-app-summary" title={summary}>{t('appSummary.' + app.id, { defaultValue: summary })}</p>
  </InventoryRow>;
}
