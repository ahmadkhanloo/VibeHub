import { FolderOpen, Minus, Plus, TerminalSquare, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { isTauri } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { useSettings } from '@/app/settings';
import { openCodexAccountTerminal, type TerminalRequest } from '@/components/RunTerminalButton';
import { ipc, type AccountsSnapshot } from '@/services/ipc';
import { contentLanguage } from '@/lib/content-language';
import { Button, CopyButton, ErrorNotice, Modal } from '@/components/ui';
import { TerminalSession, type TerminalTab } from './EmbeddedTerminal';

let nextTab = 1;
const QUICK_COMMANDS = [
  ['codex', 'startCodex'],
  ['claude', 'startClaude'],
  ['Get-Location', 'currentFolder'],
  ['Get-ChildItem', 'listFiles'],
  ['git status', 'gitStatus'],
  ['git diff', 'gitDiff'],
  ['pnpm run', 'projectScripts'],
] as const;

function TerminalPane({ tab, visible, onExit }: { tab: TerminalTab; visible: boolean; onExit: (id: number) => void }) {
  const { t } = useTranslation('accounts');
  const [error, setError] = useState<unknown>(null);
  const accountError = tab.codexAccountId && String(error).match(/^accounts:([a-zA-Z]+)$/)?.[1];
  return <div hidden={!visible}>
    {error != null && <ErrorNotice error={error} message={accountError ? t('errors.' + accountError, { defaultValue: t('errors.requestFailed') }) : undefined} />}
    <TerminalSession tab={tab} visible={visible} onError={setError} onExit={onExit} />
  </div>;
}

export function TerminalDrawer({ open, request, onClose }: {
  open: boolean; request?: TerminalRequest; onClose: () => void;
}) {
  const { t, i18n } = useTranslation(['terminal', 'ux', 'accounts', 'common']);
  const { settings, update } = useSettings();
  const { terminalProject, terminalTheme } = settings;
  const [tabs, setTabs] = useState<TerminalTab[]>([]);
  const [selected, setSelected] = useState<number>();
  const [error, setError] = useState<unknown>(null);
  const [showCommands, setShowCommands] = useState(false);
  const [accountPicker, setAccountPicker] = useState(false);
  const [accountSnapshot, setAccountSnapshot] = useState<AccountsSnapshot>();
  const [accountPickerError, setAccountPickerError] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const handled = useRef<typeof request>(undefined);
  const initialized = useRef(false);
  const exited = useRef(new Set<number>());
  const markExited = useCallback((id: number) => { exited.current.add(id); }, []);
  const choosingProject = useRef(false);
  const desktop = isTauri();
  const active = tabs.find(tab => tab.id === selected);

  const addTab = useCallback((title: string, command?: string, cwd?: string, codexAccountId?: string) => {
    const id = nextTab++;
    setTabs(current => [...current, { id, title, command, cwd, codexAccountId, themed: terminalTheme && !codexAccountId }]);
    setSelected(id);
    setShowCommands(false);
  }, [terminalTheme]);

  const chooseProject = useCallback(async () => {
    if (choosingProject.current) return;
    choosingProject.current = true;
    setError(null);
    setChoosing(true);
    try {
      const path = await openDialog({
        directory: true,
        multiple: false,
        defaultPath: terminalProject || settings.recentProjects[0],
        title: t('ux:chooseProject'),
      });
      if (typeof path === 'string') {
        update(current => ({
          terminalProject: path,
          recentProjects: [path, ...current.recentProjects.filter(project => project !== path)].slice(0, 6),
        }));
        return path;
      }
    } catch (cause) {
      setError(cause);
    } finally {
      choosingProject.current = false;
      setChoosing(false);
    }
  }, [settings.recentProjects, terminalProject, t, update]);

  const launch = useCallback(async (title: string, command: string) => {
    const cwd = terminalProject || await chooseProject();
    if (cwd) addTab(title, command, cwd);
  }, [terminalProject, chooseProject, addTab]);

  const launchCodexAccount = useCallback(async (account: { id: string; name: string }) => {
    const running = tabs.find(tab => tab.codexAccountId === account.id && !exited.current.has(tab.id));
    if (running) {
      setSelected(running.id);
      return;
    }
    const cwd = terminalProject || await chooseProject();
    if (cwd) addTab(t('accounts:cliSessionTitle', { name: account.name }), undefined, cwd, account.id);
  }, [tabs, terminalProject, chooseProject, addTab, t]);

  const chooseCodexAccount = useCallback(async () => {
    setAccountPicker(true);
    setAccountSnapshot(undefined);
    setAccountPickerError(false);
    try {
      setAccountSnapshot(await ipc.codexAccounts('list', { language: contentLanguage(i18n.language) }));
    } catch {
      setAccountPickerError(true);
    }
  }, [i18n.language]);

  useEffect(() => {
    if (!open) return;
    if (request && handled.current !== request) {
      handled.current = request;
      if ('showCommands' in request) {
        setShowCommands(true);
        return;
      }
      if (!desktop) return;
      setShowCommands(false);
      initialized.current = true;
      if ('chooseCodexAccount' in request) {
        void chooseCodexAccount();
      } else if ('codexAccount' in request) {
        void launchCodexAccount(request.codexAccount);
      } else if (request.projectTitle) {
        void launch(request.projectTitle, request.command);
      } else {
        addTab(request.command, request.command);
      }
    } else if (desktop && !initialized.current && !showCommands) {
      initialized.current = true;
      addTab('PowerShell', undefined, terminalProject || undefined);
    }
  }, [open, request, desktop, addTab, launch, launchCodexAccount, chooseCodexAccount, terminalProject, showCommands]);

  function closeActive() {
    if (!active) return;
    const index = tabs.indexOf(active);
    exited.current.delete(active.id);
    const remaining = tabs.filter(tab => tab !== active);
    setSelected(remaining[Math.max(0, index - 1)]?.id);
    setTabs(remaining);
  }

  if (!open && !tabs.length) return null;
  return <section className="vh-terminal-drawer" hidden={!open} aria-label={t('embedded.title')}>
    <header className="vh-terminal-drawer-header">
      <div className="flex items-center gap-2"><TerminalSquare size={17} aria-hidden="true" /><strong>{t('embedded.title')}</strong></div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" aria-pressed={showCommands} aria-controls={showCommands ? 'terminal-command-reference' : undefined} onClick={() => setShowCommands(value => !value)}>{t('embedded.commands')}</Button>
        <Button size="sm" variant="ghost" aria-label={t('embedded.close')} title={t('embedded.close')} onClick={onClose}><Minus size={17} aria-hidden="true" /></Button>
      </div>
    </header>
    {desktop && <>
      <div className="vh-terminal-drawer-actions">
        <Button size="sm" variant="secondary" disabled={choosing} onClick={() => void launch('Codex', 'codex')}>{t('embedded.launchCodex')}</Button>
        <Button size="sm" variant="ghost" aria-haspopup="dialog" disabled={choosing} onClick={() => void chooseCodexAccount()}>{t('accounts:chooseCliAccount')}</Button>
        <Button size="sm" variant="secondary" disabled={choosing} onClick={() => void launch('Claude Code', 'claude')}>{t('embedded.launchClaude')}</Button>
        <Button size="sm" variant="ghost" disabled={choosing} title={terminalProject || t('ux:chooseProject')} onClick={() => void chooseProject()}>
          <FolderOpen size={16} aria-hidden="true" />
          {terminalProject ? <bdi dir="ltr" className="vh-terminal-project">{terminalProject}</bdi> : t('ux:chooseProject')}
        </Button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={terminalTheme} onChange={event => update({ terminalTheme: event.target.checked })} />{t('embedded.theme')}</label>
      </div>
      <div className="vh-terminal-session-list" role="group" aria-label={t('embedded.sessions')}>
        {tabs.map(tab => <Button key={tab.id} size="sm" variant={tab === active ? 'primary' : 'ghost'} aria-pressed={tab === active} title={tab.cwd || tab.title} onClick={() => { setSelected(tab.id); setShowCommands(false); }}>
          <bdi dir="ltr" className="vh-terminal-project">{tab.title}</bdi>
        </Button>)}
        <Button size="sm" variant="ghost" aria-label={t('embedded.newShell')} title={t('embedded.newShell')} onClick={() => addTab('PowerShell', undefined, terminalProject || undefined)}><Plus size={16} aria-hidden="true" /></Button>
        {active && <Button size="sm" variant="ghost" aria-label={t('embedded.endSession')} title={t('embedded.endSession')} onClick={closeActive}><X size={16} aria-hidden="true" /></Button>}
      </div>
    </>}
    <Modal open={accountPicker} compact title={t('accounts:chooseCliAccount')} onClose={() => setAccountPicker(false)}>
      {accountPickerError ? <ErrorNotice error={t('accounts:errors.requestFailed')} message={t('accounts:errors.requestFailed')} onRetry={() => void chooseCodexAccount()} />
        : !accountSnapshot ? <p role="status">{t('common:loading')}</p>
        : <>
          {!accountSnapshot.cliReady && <p className="text-sm">{t('accounts:errors.cliMissing')}</p>}
          <ul className="space-y-2">
            {accountSnapshot.accounts.map(account => <li key={account.id} className="flex flex-wrap items-center justify-between gap-2">
              <bdi className="break-all">{account.name}</bdi>
              <Button size="sm" disabled={!accountSnapshot.cliReady || accountSnapshot.loginPending || accountSnapshot.activeId === account.id || (account.errorCode || account.error) === 'loginRequired'}
                aria-label={t('accounts:runNamedCli', { name: account.name })}
                onClick={() => { setAccountPicker(false); openCodexAccountTerminal(account.id, account.name); }}>
                {accountSnapshot.activeId === account.id ? t('accounts:active') : t('accounts:runAccountCli')}
              </Button>
            </li>)}
          </ul>
          {!accountSnapshot.accounts.length && <p className="text-sm">{t('accounts:empty')}</p>}
          <Link className="vh-link mt-3 inline-block" to="/accounts?app=chatgpt" onClick={() => setAccountPicker(false)}>{t('accounts:title')}</Link>
        </>}
    </Modal>
    <div className="vh-terminal-drawer-body">
      {error != null && <ErrorNotice error={error} />}
      {showCommands && <section id="terminal-command-reference" className="vh-terminal-reference space-y-2" aria-label={t('embedded.commands')}>
        <dl>{QUICK_COMMANDS.map(([command, key]) => <div key={command}>
          <dt><code dir="ltr">{command}</code></dt>
          <dd>{t('embedded.quick.' + key)}</dd>
          <CopyButton text={command} label={t('embedded.copyCommand', { command })} />
        </div>)}</dl>
      </section>}
      {desktop ? tabs.map(tab => <TerminalPane key={tab.id} tab={tab} visible={open && !showCommands && tab === active} onExit={markExited} />)
        : !showCommands && <p className="text-sm text-muted">{t('embedded.desktopOnly')}</p>}
    </div>
  </section>;
}
