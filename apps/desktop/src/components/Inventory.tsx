import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from './Tooltip';

export function InventoryList({ children }: { children: ReactNode }) {
  const { t } = useTranslation(['tools', 'ux']);
  return <div className="vh-inventory-list">
    <div className="vh-inventory-columns">
      <span>{t('columnName')}</span>
      <span>{t('installationFilter')}</span>
      <span>{t('columnActions')} <Tooltip text={t('ux:launchNote')} /></span>
    </div>
    {children}
  </div>;
}

export function InventoryRow({ children, status, installed, actions, extra, orderControls, className, ...props }: ComponentPropsWithoutRef<'article'> & {
  status: string;
  installed?: boolean;
  actions: ReactNode;
  extra?: ReactNode;
  orderControls?: ReactNode;
}) {
  return <article {...props} className={className ? 'vh-inventory-row ' + className : 'vh-inventory-row'}>
    <div className="vh-inventory-item">{orderControls}<div className="vh-inventory-identity">{children}</div></div>
    <span className="vh-inventory-status" data-installed={installed || undefined}>{status}</span>
    <div className="vh-inventory-actions">{actions}</div>
    {extra && <div className="vh-inventory-extra">{extra}</div>}
  </article>;
}
