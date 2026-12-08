import { useTranslation } from 'react-i18next';
import { Terminal } from 'lucide-react';
import type { DetectedApp } from '@core';
import { Button } from './ui';

interface RunRequest {
  command: string;
  projectTitle?: string;
}

export type TerminalRequest = RunRequest | { showCommands: true };

export function ShowTerminalCommandsButton() {
  const { t } = useTranslation('terminal');
  return <Button size="sm" onClick={() => window.dispatchEvent(new CustomEvent<TerminalRequest>('vibehub:open-terminal', { detail: { showCommands: true } }))}>
    <Terminal size={15} aria-hidden="true" />{t('embedded.commands')}
  </Button>;
}

export function RunTerminalButton({ command, projectTitle }: RunRequest) {
  const { t } = useTranslation('terminal');
  return <Button size="sm" onClick={() => window.dispatchEvent(new CustomEvent('vibehub:open-terminal', { detail: { command, projectTitle } }))}>
    <Terminal size={15} aria-hidden="true" />{t('embedded.runCommand')}
  </Button>;
}

export function RunCliInTerminal({ app, name }: { app: DetectedApp; name: string }) {
  if (!app.path) return null;
  // Pass the detected path as a PowerShell literal, including typographic quotes.
  const invocation = "& '" + app.path.replace(/['‘’‚‛]/g, quote => quote + quote) + "'";
  const command = app.id === 'copilot-cli'
    ? `& pwsh.exe -NoLogo -NoProfile -Command { ${invocation} }`
    : invocation;
  return <RunTerminalButton command={command} projectTitle={name} />;
}
