import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/app/settings';

export function ThemeToggle() {
  const { t } = useTranslation(['ux']);
  const { resolvedMode, update } = useSettings();
  const night = resolvedMode === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={night}
      aria-label={t('ux:themeToggle')}
      title={t(night ? 'ux:nightMode' : 'ux:dayMode')}
      className="vh-daynight"
      data-night={night || undefined}
      onClick={() => update({ themeMode: night ? 'light' : 'dark' })}
    >
      {night ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
    </button>
  );
}
