import type { AppManifest } from '@core';
import { useTranslation } from 'react-i18next';
import { RunTerminalButton } from './RunTerminalButton';
import { CopyButton } from './ui';

export function appInstallCommand(app: AppManifest) {
  const npm = app.installMethods?.find(item =>
    item.method === 'npm' && /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/.test(item.idOrUrl));
  if (npm) return `npm install -g ${app.id === 'pi' ? '--ignore-scripts ' : ''}${npm.idOrUrl}`;
  const winget = app.installMethods?.find(item => item.method === 'winget' && /^[a-z0-9][a-z0-9.-]*$/i.test(item.idOrUrl));
  return winget && `winget install --id ${winget.idOrUrl} --exact`;
}

export function InstallCommand({ command, inClaude = false }: { command: string; inClaude?: boolean }) {
  const { t } = useTranslation('tools');
  return <div className="vh-inventory-command">
    <span>{t(inClaude ? 'claudeInstallCommand' : 'installCommand')}</span>
    <code dir="ltr">{command}</code>
    <CopyButton text={command} />
    {!inClaude && <RunTerminalButton command={command} />}
  </div>;
}
