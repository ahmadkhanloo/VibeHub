import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { AppManifest } from '@core';
import { AppLogo } from './AppLogo';
import { InventoryRow } from './Inventory';
import type { ReactNode } from 'react';
import { contentLanguage, contentText } from '@/lib/content-language';
import { Ellipsis } from 'lucide-react';

export function CatalogRow({ app, unknown = false, account, reorderable = false, orderControls, sortState }: { app: AppManifest; unknown?: boolean; account?: ReactNode; reorderable?: boolean; orderControls?: ReactNode; sortState?: string }) {
  const { t, i18n } = useTranslation(['ux', 'tools']);
  const summary = contentText(app.summary, contentLanguage(i18n.language));
  const path = `/app/${app.id}`;
  return <InventoryRow className="vh-catalog-tile" data-sort-state={sortState} data-app-id={reorderable ? app.id : undefined} tabIndex={reorderable ? 0 : undefined} title={reorderable ? t('tools:reorderHint', { name: app.name }) : undefined} aria-label={reorderable ? t('tools:reorderHint', { name: app.name }) : undefined} aria-keyshortcuts={reorderable ? 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight' : undefined} orderControls={reorderable && <details className="vh-inventory-menu vh-inventory-more" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }} onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}><summary title={t('tools:moreAppActions', { name: app.name })} aria-label={t('tools:moreAppActions', { name: app.name })}><Ellipsis size={17} aria-hidden="true" /></summary><div className="vh-inventory-menu-panel">{orderControls}</div></details>} actions={<>
    <Link className="vh-button vh-button-secondary" to={path + '?tab=guide'}>{t('tools:installationGuide')}</Link>
    {account}
  </>}>
    <Link className="vh-app-identity" to={path}><AppLogo appId={app.id} name={app.name} size={reorderable ? 48 : 32} cli={app.kind === 'cli_agent'} /><h2><bdi>{app.name}</bdi>{unknown && <span className="vh-inventory-status" role="status">{t('unknown')}</span>}</h2></Link>
    <p className="vh-app-summary" title={summary}>{t('appSummary.' + app.id, { defaultValue: summary })}</p>
  </InventoryRow>;
}
