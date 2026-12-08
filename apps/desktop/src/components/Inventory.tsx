import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from './Tooltip';

export function InventoryList({ children, cards = false }: { children: ReactNode; cards?: boolean }) {
  const { t } = useTranslation(['tools', 'ux']);
  return <div className={cards ? 'vh-inventory-list vh-inventory-cards' : 'vh-inventory-list'}>
    {!cards && <div className="vh-inventory-columns">
      <span>{t('columnName')}</span>
      <span>{t('columnActions')} <Tooltip text={t('ux:launchNote')} /></span>
    </div>}
    {children}
  </div>;
}

export function InventoryRow({ children, actions, extra, orderControls, className, ...props }: ComponentPropsWithoutRef<'article'> & {
  actions: ReactNode;
  extra?: ReactNode;
  orderControls?: ReactNode;
}) {
  return <article {...props} className={className ? 'vh-inventory-row ' + className : 'vh-inventory-row'}>
    <div className="vh-inventory-item">{orderControls}<div className="vh-inventory-identity">{children}</div></div>
    <div className="vh-inventory-actions">{actions}</div>
    {extra && <div className="vh-inventory-extra">{extra}</div>}
  </article>;
}
