import { FolderOpen, Minus, Plus, TerminalSquare, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isTauri } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { useSettings } from '@/app/settings';
import type { TerminalRequest } from '@/components/RunTerminalButton';
import { Button, CopyButton, ErrorNotice } from '@/components/ui';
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

function TerminalPane({ tab, visible }: { tab: TerminalTab; visible: boolean }) {
  const [error, setError] = useState<unknown>(null);
  return <div className="vh-terminal-pane" hidden={!visible}>
    {error != null && <ErrorNotice error={error} />}
    <TerminalSession tab={tab} visible={visible} onError={setError} />
  </div>;
}

export function TerminalDrawer({ open, request, onClose }: {
  open: boolean; request?: TerminalRequest; onClose: () => void;
}) {
  const { t } = useTranslation(['terminal', 'ux']);
  const { settings, update } = useSettings();
  const { terminalProject, terminalTheme } = settings;
  const [tabs, setTabs] = useState<TerminalTab[]>([]);
  const [selected, setSelected] = useState<number>();
  const [error, setError] = useState<unknown>(null);
  const [showCommands, setShowCommands] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [height, setHeight] = useState<number>();
  const resizeStart = useRef<{ pointerId: number; y: number; height: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const handled = useRef<typeof request>(undefined);
  const initialized = useRef(false);
  const choosingProject = useRef(false);
  const desktop = isTauri();
  const active = tabs.find(tab => tab.id === selected);
  const maxHeight = Math.max(112, Math.floor(window.innerHeight * 0.45));
  const clampHeight = (value: number) => Math.min(maxHeight, Math.max(112, Math.round(value)));
  const currentHeight = () => bodyRef.current?.getBoundingClientRect().height ?? height ?? 112;

  const addTab = useCallback((title: string, command?: string, cwd?: string) => {
    const id = nextTab++;
    setTabs(current => [...current, { id, title, command, cwd, themed: terminalTheme }]);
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
      if (request.projectTitle) {
        void launch(request.projectTitle, request.command);
      } else {
        addTab(request.command, request.command);
      }
    } else if (desktop && !initialized.current && !showCommands) {
      initialized.current = true;
      addTab('PowerShell', undefined, terminalProject || undefined);
    }
  }, [open, request, desktop, addTab, launch, terminalProject, showCommands]);

  function closeActive() {
    if (!active) return;
    const index = tabs.indexOf(active);
    const remaining = tabs.filter(tab => tab !== active);
    setSelected(remaining[Math.max(0, index - 1)]?.id);
    setTabs(remaining);
  }

  if (!open && !tabs.length) return null;
  return <section className="vh-terminal-drawer" hidden={!open} aria-label={t('embedded.title')}>
    <div className="vh-terminal-resize" role="separator" tabIndex={0} aria-label={t('embedded.resize')} title={t('embedded.resize')}
      aria-orientation="horizontal" aria-controls="terminal-drawer-body" aria-valuemin={112} aria-valuemax={maxHeight} aria-valuenow={clampHeight(height ?? currentHeight())}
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
        const next = event.key === 'ArrowUp' ? currentHeight() + 24 : event.key === 'ArrowDown' ? currentHeight() - 24 : event.key === 'Home' ? 112 : event.key === 'End' ? maxHeight : null;
        if (next === null) return;
        event.preventDefault(); setHeight(clampHeight(next));
      }} />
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
    <div id="terminal-drawer-body" ref={bodyRef} className="vh-terminal-drawer-body" data-resized={height !== undefined || undefined} style={height !== undefined ? { height: `min(${height}px, 45vh)` } : undefined}>
      {error != null && <ErrorNotice error={error} />}
      {showCommands && <section id="terminal-command-reference" className="vh-terminal-reference space-y-2" aria-label={t('embedded.commands')}>
        <dl>{QUICK_COMMANDS.map(([command, key]) => <div key={command}>
          <dt><code dir="ltr">{command}</code></dt>
          <dd>{t('embedded.quick.' + key)}</dd>
          <CopyButton text={command} label={t('embedded.copyCommand', { command })} />
        </div>)}</dl>
      </section>}
      {desktop ? tabs.map(tab => <TerminalPane key={tab.id} tab={tab} visible={open && !showCommands && tab === active} />)
        : !showCommands && <p className="text-sm text-muted">{t('embedded.desktopOnly')}</p>}
    </div>
  </section>;
}
