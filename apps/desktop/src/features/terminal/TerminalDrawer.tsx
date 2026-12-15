import { BookOpen, FolderOpen, Minus, PanelLeft, Plus, Settings2, TerminalSquare, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { isTauri } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { useSettings } from '@/app/settings';
import { openCodexAccountTerminal, type TerminalRequest } from '@/components/RunTerminalButton';
import { ipc, type AccountsSnapshot } from '@/services/ipc';
import { contentLanguage } from '@/lib/content-language';
import { Tooltip } from '@/components/Tooltip';
import { Badge, Button, CopyButton, ErrorNotice, Modal } from '@/components/ui';
import { TerminalSession, type TerminalTab } from './EmbeddedTerminal';

let nextTab = 1;
const MIN_DRAWER_HEIGHT = 180;
const NARROW_TERMINAL = '(max-width: 1000px)';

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
  return <div className="vh-terminal-pane" hidden={!visible}>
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
  const [actionsOpen, setActionsOpen] = useState(false);
  const [railOverride, setRailOverride] = useState<boolean>();
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW_TERMINAL).matches);
  const collapsed = railOverride ?? narrow;
  const drawer = useRef<HTMLElement>(null);
  const [height, setHeight] = useState<number>();
  const resizeStart = useRef<{ pointerId: number; y: number; height: number } | null>(null);
  const maxHeight = Math.max(MIN_DRAWER_HEIGHT, Math.floor(window.innerHeight * 0.65));
  const clampHeight = (value: number) => Math.min(maxHeight, Math.max(MIN_DRAWER_HEIGHT, Math.round(value)));
  const currentHeight = () => drawer.current?.getBoundingClientRect().height ?? height ?? MIN_DRAWER_HEIGHT;
  const toolbar = useRef<HTMLDivElement>(null);
  const actionsButton = useRef<HTMLButtonElement>(null);
  const sessionList = useRef<HTMLDivElement>(null);
  const [accountPicker, setAccountPicker] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [accountSnapshot, setAccountSnapshot] = useState<AccountsSnapshot>();
  const [accountPickerError, setAccountPickerError] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const handled = useRef<typeof request>(undefined);
  const initialized = useRef(false);
  const [exited, setExited] = useState<ReadonlySet<number>>(() => new Set());
  const markExited = useCallback((id: number) => {
    setExited(current => new Set(current).add(id));
  }, []);
  const choosingProject = useRef(false);
  const desktop = isTauri();
  const active = tabs.find(tab => tab.id === selected);

  useEffect(() => {
    const query = matchMedia(NARROW_TERMINAL);
    const resize = () => {
      setNarrow(query.matches);
      setRailOverride(undefined);
    };
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);

  useEffect(() => {
    if (!open || !actionsOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !toolbar.current?.contains(event.target)) setActionsOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [actionsOpen, open]);

  useEffect(() => {
    if (!open) return;
    const list = sessionList.current;
    const row = list?.querySelector('[data-active="true"]');
    if (!list || !row) return;
    const bounds = list.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [open, selected]);

  function dismissMenu(restoreFocus = false) {
    setActionsOpen(false);
    if (restoreFocus) actionsButton.current?.focus();
  }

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
    const running = tabs.find(tab => tab.codexAccountId === account.id && !exited.has(tab.id));
    if (running) {
      setSelected(running.id);
      setShowCommands(false);
      return;
    }
    const cwd = terminalProject || await chooseProject();
    if (cwd) addTab(t('accounts:cliSessionTitle', { name: account.name }), undefined, cwd, account.id);
  }, [tabs, exited, terminalProject, chooseProject, addTab, t]);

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
      setActionsOpen(false);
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
    setExited(current => new Set([...current].filter(id => id !== active.id)));
    const remaining = tabs.filter(tab => tab !== active);
    const next = remaining[Math.max(0, index - 1)]?.id;
    setSelected(next);
    setTabs(remaining);
    if (showCommands || next === undefined) actionsButton.current?.focus();
  }

  function closeTerminal() {
    setConfirmClose(false);
    setAccountPicker(false);
    setShowCommands(false);
    setError(null);
    setSelected(undefined);
    setTabs([]);
    setExited(new Set());
    initialized.current = false;
    onClose();
  }

  if (!open && !tabs.length) return null;
  return <section ref={drawer} id="terminal-drawer" className="vh-terminal-drawer" hidden={!open} aria-label={t('embedded.title')}
    style={height === undefined ? undefined : { height }}>
    <div className="vh-terminal-resize" role="separator" tabIndex={0} aria-label={t('embedded.resize')} title={t('embedded.resize')}
      aria-orientation="horizontal" aria-controls="terminal-drawer-body" aria-valuemin={MIN_DRAWER_HEIGHT}
      aria-valuemax={maxHeight} aria-valuenow={clampHeight(height ?? currentHeight())}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        resizeStart.current = { pointerId: event.pointerId, y: event.clientY, height: currentHeight() };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = resizeStart.current;
        if (start?.pointerId === event.pointerId) setHeight(clampHeight(start.height + start.y - event.clientY));
      }}
      onLostPointerCapture={event => {
        if (resizeStart.current?.pointerId === event.pointerId) resizeStart.current = null;
      }}
      onKeyDown={event => {
        const next = event.key === 'ArrowUp' ? currentHeight() + 24 : event.key === 'ArrowDown' ? currentHeight() - 24
          : event.key === 'Home' ? MIN_DRAWER_HEIGHT : event.key === 'End' ? maxHeight : null;
        if (next === null) return;
        event.preventDefault();
        setHeight(clampHeight(next));
      }} />
    <header className="vh-terminal-drawer-header">
      <div ref={toolbar} className="vh-terminal-toolbar" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) dismissMenu();
      }} onKeyDown={event => {
        if (event.key === 'Escape' && actionsOpen) {
          event.stopPropagation();
          dismissMenu(true);
        }
      }}>
        {desktop && <Button size="sm" variant="ghost" className="vh-terminal-rail-toggle"
          aria-label={t(collapsed ? 'embedded.expandSessions' : 'embedded.collapseSessions')}
          title={t(collapsed ? 'embedded.expandSessions' : 'embedded.collapseSessions')}
          aria-expanded={!collapsed} aria-controls="terminal-session-list" onClick={() => {
            dismissMenu();
            setRailOverride(!collapsed);
          }}><PanelLeft size={16} aria-hidden="true" /></Button>}
        <div className="vh-terminal-menu-anchor">
          <Button ref={actionsButton} size="sm" variant="ghost" aria-expanded={actionsOpen} aria-controls="terminal-actions-menu" onClick={() => setActionsOpen(value => !value)}>
            <Plus size={16} aria-hidden="true" />{t('embedded.actions')}
          </Button>
          <div id="terminal-actions-menu" className="vh-terminal-popover" hidden={!actionsOpen}>
            {desktop && <>
              <div className="vh-terminal-menu-label">{t('embedded.openSession')}</div>
              <Button size="sm" variant="ghost" onClick={() => { dismissMenu(true); addTab('PowerShell', undefined, terminalProject || undefined); }}>
                <TerminalSquare size={16} aria-hidden="true" />{t('embedded.newShell')}
              </Button>
              <Button size="sm" variant="ghost" disabled={choosing} onClick={() => { dismissMenu(true); void launch('Codex', 'codex'); }}>
                <TerminalSquare size={16} aria-hidden="true" />{t('embedded.launchCodex')}
              </Button>
              <Button size="sm" variant="ghost" aria-haspopup="dialog" disabled={choosing} onClick={() => { dismissMenu(true); void chooseCodexAccount(); }}>
                <UserRound size={16} aria-hidden="true" />{t('accounts:chooseCliAccount')}
              </Button>
              <Button size="sm" variant="ghost" disabled={choosing} onClick={() => { dismissMenu(true); void launch('Claude Code', 'claude'); }}>
                <TerminalSquare size={16} aria-hidden="true" />{t('embedded.launchClaude')}
              </Button>
              {collapsed && active && <Button size="sm" variant="ghost" onClick={() => { dismissMenu(true); closeActive(); }}>
                <X size={15} aria-hidden="true" />{t('embedded.endSession')}
              </Button>}
              <div className="vh-terminal-menu-label vh-terminal-menu-separator">{t('embedded.projectAndSettings')}</div>
              <Button size="sm" variant="ghost" disabled={choosing} onClick={() => { dismissMenu(true); void chooseProject(); }}>
                <FolderOpen size={16} aria-hidden="true" />{t('ux:chooseProject')}
              </Button>
            </>}
            <Button size="sm" variant="ghost" aria-pressed={showCommands} aria-controls={showCommands ? 'terminal-command-reference' : undefined} onClick={() => { setShowCommands(value => !value); dismissMenu(true); }}>
              <BookOpen size={16} aria-hidden="true" />{t('embedded.commands')}
            </Button>
            {desktop && <label className="vh-terminal-theme">
              <Settings2 size={16} aria-hidden="true" />{t('embedded.theme')}<input type="checkbox" checked={terminalTheme} onChange={event => update({ terminalTheme: event.target.checked })} />
            </label>}
          </div>
        </div>
      </div>
      <div className="vh-terminal-window-controls">
        <Button size="sm" variant="ghost" aria-label={t('embedded.close')} title={t('embedded.close')} onClick={() => { dismissMenu(); onClose(); }}><Minus size={17} aria-hidden="true" /></Button>
        <Button size="sm" variant="ghost" disabled={choosing} aria-haspopup={tabs.length ? 'dialog' : undefined} aria-label={t('embedded.closeTerminal')} title={t('embedded.closeTerminal')} onClick={() => {
          dismissMenu();
          if (tabs.length) setConfirmClose(true);
          else closeTerminal();
        }}><X size={17} aria-hidden="true" /></Button>
      </div>
    </header>
    <div className="vh-terminal-workspace">
      {desktop && <aside className="vh-terminal-rail" data-collapsed={collapsed} aria-label={t('embedded.sessions')}>
        <div ref={sessionList} className="vh-terminal-session-list" id="terminal-session-list" role="group" aria-label={t('embedded.sessions')}>
          {tabs.map((tab, index) => {
            const select = <Button size="sm" variant="ghost" className="vh-terminal-session" aria-label={tab.title} aria-pressed={tab === active} onClick={() => { setSelected(tab.id); setShowCommands(false); dismissMenu(); }}>
              <TerminalSquare size={15} aria-hidden="true" />
              {collapsed ? <span className="vh-terminal-session-number" aria-hidden="true">{index + 1}</span> : <bdi className="vh-terminal-truncate">{tab.title}</bdi>}
            </Button>;
            return <div key={tab.id} className="vh-terminal-session-row" data-active={tab === active}>
              <Tooltip text={tab.title} placement="side">{select}</Tooltip>
              {!collapsed && tab === active && <Button size="sm" variant="ghost" className="vh-terminal-end-session" aria-label={t('embedded.endSession')} title={t('embedded.endSession')} onClick={closeActive}><X size={14} aria-hidden="true" /></Button>}
            </div>;
          })}
        </div>
      </aside>}
      <div id="terminal-drawer-body" className="vh-terminal-drawer-body">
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
    </div>
    {desktop && active && <footer className="vh-terminal-statusbar">
      {active.cwd && <span className="vh-terminal-directory" title={active.cwd} aria-label={t('embedded.sessionFolder')}>
        <FolderOpen size={14} aria-hidden="true" /><bdi dir="ltr" className="vh-terminal-truncate">{active.cwd}</bdi>
      </span>}
      <span className="vh-terminal-session-status" data-exited={exited.has(active.id)}>
        <span aria-hidden="true" />{t(exited.has(active.id) ? 'embedded.sessionEnded' : 'embedded.sessionActive')}
      </span>
    </footer>}
    <Modal open={open && confirmClose} compact title={t('embedded.closeTerminal')} onClose={() => setConfirmClose(false)}
      footer={<>
        <Button data-autofocus onClick={() => setConfirmClose(false)}>{t('common:cancel')}</Button>
        <Button variant="danger" onClick={closeTerminal}>{t('embedded.closeAllSessions')}</Button>
      </>}>
      <p>{t('embedded.closeTerminalHint')}</p>
    </Modal>
    <Modal open={open && accountPicker} compact title={t('accounts:chooseCliAccount')} onClose={() => setAccountPicker(false)}>
      {accountPickerError ? <ErrorNotice error={t('accounts:errors.requestFailed')} message={t('accounts:errors.requestFailed')} onRetry={() => void chooseCodexAccount()} />
        : !accountSnapshot ? <p role="status">{t('common:loading')}</p>
        : <>
          {!accountSnapshot.cliReady && <p className="text-sm">{t('accounts:errors.cliMissing')}</p>}
          <ul className="vh-cli-account-list">
            {accountSnapshot.accounts.map(account => {
              const isDefault = accountSnapshot.activeId === account.id;
              const cliActive = accountSnapshot.cliActiveIds?.includes(account.id);
              const launchLabel = t('accounts:runNamedCli', { name: account.name });
              return <li key={account.id} className="vh-cli-account-row">
                <div className="vh-cli-account-avatar" aria-hidden="true"><UserRound size={17} /></div>
                <div className="vh-cli-account-identity">
                  <strong><bdi>{account.name}</bdi></strong>
                  {(isDefault || cliActive) && <div className="vh-cli-account-status">
                    {isDefault && <Badge tone="primary">{t('accounts:active')}</Badge>}
                    {cliActive && <Badge tone="success">{t('accounts:activeInCli')}</Badge>}
                  </div>}
                </div>
                <Button size="sm" variant="secondary" className="vh-cli-account-run"
                  disabled={!accountSnapshot.cliReady || accountSnapshot.loginPending || isDefault || (account.errorCode || account.error) === 'loginRequired'}
                  aria-label={launchLabel} title={isDefault ? t('accounts:errors.cliDesktopAccount') : launchLabel}
                  onClick={() => { setAccountPicker(false); openCodexAccountTerminal(account.id, account.name); }}>
                  <TerminalSquare size={15} aria-hidden="true" />{t('accounts:runAccountCli')}
                </Button>
              </li>;
            })}
          </ul>
          {!accountSnapshot.accounts.length && <p className="text-sm">{t('accounts:empty')}</p>}
          <Link className="vh-link vh-cli-account-manage" to="/accounts?app=chatgpt" onClick={() => setAccountPicker(false)}>{t('accounts:manageAccounts')}</Link>
        </>}
    </Modal>
  </section>;
}
