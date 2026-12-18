import { SearchButton } from '@/features/explore/SearchButton';
import { FeedActivity } from './FeedActivity';
import { Tooltip } from '@/components/Tooltip';
import { Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  House,
  BookOpen,
  Newspaper,
  GraduationCap,
  Hammer,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  Terminal,
  UsersRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useSettings } from './settings';
import { useCatalog } from '@/lib/catalog';
import { learningView } from '@/features/learning/sections';
import { Button, Spinner } from '@/components/ui';
import { ThemeToggle } from '@/components/ThemeToggle';
import { WindowControls, useNativeWindow } from './WindowTitlebar';
import type { TerminalRequest } from '@/components/RunTerminalButton';
import { TerminalDrawer } from '@/features/terminal/TerminalDrawer';
import vibeHubMark from '@/assets/vibehub-mark.svg';

interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  /** Longer wording for the collapsed rail, where the label is an icon only. */
  hint?: string;
}

function LanguageFlag({ language }: { language: 'fa' | 'en' | 'zh' }) {
  return <svg className="vh-language-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
    {language === 'fa' ? <><path fill="#239f40" d="M0 0h30v7H0z"/><path fill="#fff" d="M0 7h30v6H0z"/><path fill="#da0000" d="M0 13h30v7H0z"/><path fill="#da0000" d="M15 7.3c-.9 1.1-.7 2.3-.1 2.9-.9-.4-1.6-1.1-1.8-2-.6 1.3-.1 2.8 1.3 3.2l.6 1 .6-1c1.4-.4 1.9-1.9 1.3-3.2-.2.9-.9 1.6-1.8 2 .6-.6.8-1.8-.1-2.9z"/></> : language === 'en' ? <><path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" strokeWidth="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" strokeWidth="1.7" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" strokeWidth="6" d="M15 0v20M0 10h30"/><path stroke="#c8102e" strokeWidth="3" d="M15 0v20M0 10h30"/></> : <><path fill="#de2910" d="M0 0h30v20H0z"/><path fill="#ffde00" d="m5 2 .7 2.2h2.3L6.1 5.5l.7 2.2L5 6.4 3.2 7.7l.7-2.2L2 4.2h2.3z"/><circle cx="10" cy="2.5" r=".65" fill="#ffde00"/><circle cx="12" cy="4.7" r=".65" fill="#ffde00"/><circle cx="12" cy="7.2" r=".65" fill="#ffde00"/><circle cx="10" cy="9" r=".65" fill="#ffde00"/></>}
  </svg>;
}

interface NavGroup {
  id: string;
  caption?: string;
  items: NavItem[];
}

function RouteView({ main }: { main: RefObject<HTMLElement | null> }) {
  const { pathname, hash } = useLocation();
  const hasAnchor = Boolean(hash);
  useEffect(() => {
    if (hasAnchor) return;
    // Wait for the lazy page and for any closing dialog to restore its focus.
    const frame = requestAnimationFrame(() => {
      const content = main.current;
      // A user can reach the newly mounted controls before the next frame.
      // Keep focus inside an open top-bar details menu (for example the language
      // picker): moving it to the page heading closes the menu via its blur handler.
      const active = document.activeElement;
      if (content?.contains(active) || (active instanceof Element && active.closest('details[open]'))) return;
      content?.scrollTo(0, 0);
      const target = content?.querySelector<HTMLElement>('h1') ?? content;
      target?.setAttribute('tabindex', '-1');
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [main, pathname, hasAnchor]);
  return <Outlet />;
}

export function AppShell() {
  const { t } = useTranslation(['ux', 'nav', 'common', 'workshop', 'learning', 'tools', 'settings']);
  const { settings, update } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const native = useNativeWindow();
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width:1099px)').matches);
  const [railOnly, setRailOnly] = useState(() => matchMedia('(max-width:700px)').matches);
  const [sidebarChoice, setSidebarChoice] = useState<boolean>();
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalRequest, setTerminalRequest] = useState<TerminalRequest>();
  const collapsed = railOnly || (sidebarChoice ?? narrow);
  const logo = useRef<HTMLButtonElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const terminalToggle = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const open = (event: Event) => {
      const request = (event as CustomEvent<TerminalRequest>).detail;
      if (request) setTerminalRequest(request);
      setTerminalOpen(true);
    };
    window.addEventListener('vibehub:open-terminal', open);
    return () => window.removeEventListener('vibehub:open-terminal', open);
  }, []);
  useEffect(() => {
    const compact = matchMedia('(max-width:1099px)');
    const iconsOnly = matchMedia('(max-width:700px)');
    const resize = () => { setNarrow(compact.matches); setRailOnly(iconsOnly.matches); };
    compact.addEventListener('change', resize);
    iconsOnly.addEventListener('change', resize);
    return () => {
      compact.removeEventListener('change', resize);
      iconsOnly.removeEventListener('change', resize);
    };
  }, []);

  const changeSidebar = (close: boolean) => {
    setSidebarChoice(close);
    requestAnimationFrame(() => (close ? logo.current : toggle.current)?.focus());
  };

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const scroll = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      target.scrollIntoView({ block: 'start' });
      return true;
    };
    if (scroll() || !main.current) return;
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
    observer.observe(main.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [location.pathname, location.search, location.hash]);

  const { articles } = useCatalog();
  const article = articles.find(article => location.pathname === `/learning/${article.id}`);
  const currentLearningView = learningView(new URLSearchParams(location.search), article);

  // Workshop mode narrows the sidebar to the beginner path: the four primary
  // destinations replace the full tool surface, and Settings stays in the
  // footer so the mode can be turned off from the same place it was enabled.
  const groups: NavGroup[] = settings.workshopMode
    ? [
        {
          id: 'workshop',
          items: [
            { to: '/', icon: House, label: t('nav:home') },
            { to: '/workshop', icon: Hammer, label: t('workshop:title') },
            { to: '/learning', icon: GraduationCap, label: t('learning:guidesView') },
            { to: '/connections/api', icon: Network, label: t('ux:apiNotebook') },
          ],
        },
      ]
    : [
        {
          id: 'workspace',
          items: [
            { to: '/', icon: House, label: t('ux:workspace'), hint: t('ux:workspace') },
            { to: '/tools', icon: Terminal, label: t('nav:helpers'), hint: t('nav:helpersHint') },
            { to: '/helpers', icon: Wrench, label: t('tools:inventory.helpers') },
          ],
        },
        {
          id: 'connections',
          caption: t('nav:groups.connections'),
          items: [
            { to: '/accounts', icon: UsersRound, label: t('nav:accounts'), hint: t('nav:accountsHint') },
            { to: '/connections/api', icon: Network, label: t('ux:apiNotebook'), hint: t('ux:apiNotebook') },
            { to: '/connections/proxy', icon: Shield, label: t('nav:proxy') },
          ],
        },
        {
          id: 'learn',
          caption: t('nav:groups.learn'),
          items: [
            { to: '/learning', icon: GraduationCap, label: t('learning:guidesView') },
            { to: '/learning?view=reference', icon: BookOpen, label: t('learning:referenceView') },
            { to: '/learning?view=news', icon: Newspaper, label: t('learning:newsView') },
          ],
        },
      ];

  const link = (item: NavItem) => {
    const learningTarget = item.to === '/learning' ? 'guides'
      : item.to === '/learning?view=reference' ? 'reference'
      : item.to === '/learning?view=news' ? 'news' : null;
    const currentView = learningTarget !== null && currentLearningView === learningTarget;
    const exact = learningTarget ? location.pathname === '/learning' && currentView : location.pathname === item.to;
    const section = (item.to === '/' && location.pathname.startsWith('/app/')) ||
      (currentView && location.pathname.startsWith('/learning/'));
    const content = (
      <Link
        key={item.to}
        to={item.to}
        aria-current={exact ? 'page' : section ? 'location' : undefined}
        aria-label={item.label}
        title={!collapsed && item.hint ? item.hint : undefined}
        className={'vh-nav-link' + (section ? ' is-active' : '')}
      >
        <item.icon aria-hidden="true" size={18} />
        <span className="vh-nav-label">{item.label}</span>
      </Link>
    );
    return collapsed
      ? <Tooltip key={item.to} text={item.hint ?? item.label} placement="side">{content}</Tooltip>
      : content;
  };

  return (
    <div className="vh-shell">
      <a
        className="vh-skip"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        {t('ux:skipMain')}
      </a>
      <header className="vh-topbar" data-native={native || undefined}>
        <SearchButton />
        <Button ref={terminalToggle} size="sm" variant={terminalOpen ? 'primary' : 'ghost'} className="vh-terminal-topbar-button"
          onClick={() => setTerminalOpen(value => !value)} aria-expanded={terminalOpen}
          aria-controls={terminalOpen ? 'terminal-drawer' : undefined} aria-label={t('nav:terminal')} title={t('nav:terminal')}>
          <Terminal size={16} aria-hidden="true" /><span>{t('nav:terminal')}</span>
        </Button>
        <span className="vh-topbar-drag" data-tauri-drag-region aria-hidden="true" />
        <details className="vh-language-toggle" dir="ltr" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }} onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}>
          <summary aria-label={t('settings:appearance.language')} title={t('settings:appearance.language')}><LanguageFlag language={settings.language} /><span aria-hidden="true">⌄</span></summary>
          <div className="vh-language-menu">
          {([
            { value: 'fa', label: 'فارسی' },
            { value: 'en', label: 'English' },
            { value: 'zh', label: '简体中文' },
          ] as const).map(({ value, label }) => <button key={value} type="button"
            aria-label={label} title={label} aria-pressed={settings.language === value}
            onClick={event => { update({ language: value }); event.currentTarget.closest('details')!.open = false; }}><LanguageFlag language={value} /><span>{label}</span>{settings.language === value && <span aria-hidden="true"> ✓</span>}</button>)}
          </div>
        </details>
        <ThemeToggle />
        <WindowControls />
      </header>
      <div className="vh-shell-body">
        <aside className={'vh-sidebar ' + (collapsed ? 'collapsed' : '')}>
          <div className="vh-sidebar-brand">
            <button
              ref={logo}
              type="button"
              className="vh-sidebar-logo"
              aria-label={t(collapsed && !railOnly ? 'nav:expand' : 'common:appName')}
              title={t(collapsed && !railOnly ? 'nav:expand' : 'nav:home')}
              aria-expanded={collapsed && !railOnly ? false : undefined}
              onClick={() => {
                if (collapsed && !railOnly) changeSidebar(false);
                else navigate('/');
              }}
            >
              <img src={vibeHubMark} alt="" aria-hidden="true" width={28} height={28} />
              {collapsed && !railOnly && <PanelLeftOpen className="vh-sidebar-logo-expand" aria-hidden="true" size={18} />}
            </button>
            {!collapsed && (
              <div className="vh-brand-copy">
                <span dir={settings.language === 'fa' ? 'rtl' : 'ltr'}>{t('common:appName')}</span>
              </div>
            )}
            {!collapsed && (
              <Button
                ref={toggle}
                variant="ghost"
                className="vh-sidebar-toggle"
                aria-expanded="true"
                aria-label={t('nav:collapse')}
                title={t('nav:collapse')}
                onClick={() => changeSidebar(true)}
              >
                <PanelLeftClose aria-hidden="true" size={18} />
              </Button>
            )}
          </div>
          <nav aria-label={t('ux:mainNav')} className="vh-nav">
            {groups.map((group) => (
              <div key={group.id} className="vh-nav-group">
                {group.caption && !collapsed && (
                  <>
                    <span className="sr-only">{group.caption}</span>
                    <hr className="vh-nav-sep" aria-hidden="true" />
                  </>
                )}
                {group.items.map(link)}
              </div>
            ))}
          </nav>
          <div className="vh-nav-footer">
            {link({ to: '/settings', icon: Settings, label: t('ux:settings') })}
          </div>
        </aside>
        <div className="vh-shell-main">
          <main id="main-content" ref={main} tabIndex={-1} className="vh-main">
            <div className="vh-content">
              <FeedActivity />
              <Suspense fallback={<Spinner />}>
                <RouteView main={main} />
              </Suspense>
            </div>
          </main>
          <TerminalDrawer open={terminalOpen} request={terminalRequest} onClose={() => {
            setTerminalOpen(false);
            requestAnimationFrame(() => terminalToggle.current?.focus());
          }} />
        </div>
      </div>
    </div>
  );
}
