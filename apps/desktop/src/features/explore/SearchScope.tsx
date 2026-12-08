import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui';

export type SearchScopeValue = 'all' | 'learning' | 'reference';
export function SearchScope({ value, onChange }: {
  value: SearchScopeValue;
  onChange: (scope: SearchScopeValue) => void;
}) {
  const { t } = useTranslation(['ux', 'nav']);
  return <Select aria-label={t('searchScope')} value={value} onChange={onChange} options={[
    { value: 'all', label: t('searchScopeAll') },
    { value: 'learning', label: t('searchLessons') },
    { value: 'reference', label: t('searchGuides') },
  ]} />;
}
