import { useTranslation } from 'react-i18next';
import { useSettings } from '@/app/settings';
import { Select } from '@/components/ui';

export type SearchScopeValue = 'all' | 'learning' | 'reference';
export function SearchScope({ value, onChange }: {
  value: SearchScopeValue;
  onChange: (scope: SearchScopeValue) => void;
}) {
  const { t } = useTranslation(['ux', 'nav']);
  const { settings } = useSettings();
  return <Select aria-label={t('searchScope')} value={!settings.showLearningPath && value === 'learning' ? 'all' : value} onChange={onChange} options={[
    { value: 'all', label: t('searchScopeAll') },
    ...(settings.showLearningPath ? [{ value: 'learning' as const, label: t('searchLessons') }] : []),
    { value: 'reference', label: t('searchGuides') },
  ]} />;
}
