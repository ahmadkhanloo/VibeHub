import playwrightLogo from '@/assets/playwright-logo.svg';
import ponytailLogo from '@/assets/ponytail-logo.png';
import { tutorialTopic, type LearningTutorial } from '@core';
import extensions from '../../../../content/learning/extensions.json';
import { Link } from 'react-router-dom';
import { openUrl } from '@tauri-apps/plugin-opener';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Brain, ClipboardList, Drama, FlaskConical, Palette, PenLine, Radar, Ribbon, Sparkles, Wrench } from 'lucide-react';
import { ipc, type ToolchainStatus } from '@/services/ipc';
import { Button, CopyButton, EmptyState, ErrorNotice } from './ui';
import { RunTerminalButton } from './RunTerminalButton';
import { useCatalog } from '@/lib/catalog';
import { contentLanguage, contentText } from '@/lib/content-language';
import { helperInstall } from './helper-install';
import { MarkdownContent } from './MarkdownContent';

const HELPER_TOOLS = [
  { id: 'playwright', key: 'playwright', Icon: FlaskConical },
  { id: 'repowise', key: 'repowise', Icon: Radar },
  { id: 'tastelab', key: 'tastelab', Icon: Palette },
  { id: 'affectui', key: 'affectui', Icon: Palette },
  { id: 'hindsight', key: 'hindsight', Icon: Brain },
  { id: 'spec-kit', key: 'specKit', Icon: ClipboardList },
] as const;

const SKILL_TOOLS = [
  { id: 'ponytail', key: 'ponytail', Icon: Ribbon },
  { id: 'ui-ux-pro-max', key: 'uiux', Icon: Palette },
  { id: 'unslop', key: 'unslop', Icon: PenLine },
  { id: 'stageshow', key: 'stageshow', Icon: Drama },
] as const;
const PLUGIN_TOOLS = [
  { id: 'superpowers', key: 'superpowers', Icon: Sparkles },
  { id: 'dsh-workspace-hygiene', key: 'dsh', Icon: Wrench },
] as const;

type HelperTool = (typeof HELPER_TOOLS)[number] | (typeof SKILL_TOOLS)[number] | (typeof PLUGIN_TOOLS)[number];
export const HELPER_CATEGORIES = ['testing', 'design', 'documents', 'projects', 'connections', 'extensions'] as const;
export type HelperCategory = typeof HELPER_CATEGORIES[number];
const recommended = new Set(['playwright', 'repowise', 'hindsight', 'superpowers', 'ponytail', 'spec-kit']);
const helperGroups: Record<string, HelperCategory> = {
  playwright: 'testing', repowise: 'projects', hindsight: 'projects', tastelab: 'design', affectui: 'design',
  ponytail: 'projects', 'ui-ux-pro-max': 'design', unslop: 'documents', stageshow: 'design',
  superpowers: 'projects', 'dsh-workspace-hygiene': 'projects', 'spec-kit': 'projects',
};
function catalogGroup(tool: LearningTutorial): HelperCategory {
  switch (tutorialTopic(tool)) {
    case 'testing': return 'testing';
    case 'ui': return 'design';
    case 'documents': return 'documents';
    case 'models': case 'integrations': return 'connections';
    default: return 'extensions';
  }
}
function HelperTags({ kind, id }: { kind: 'tool' | 'skill' | 'plugin'; id: string }) {
  const { t } = useTranslation('tools');
  return <span className="vh-helper-tags"><span>{t(`helperKind.${kind}`)}</span>{recommended.has(id) && <span>{t('helperCategory.recommended')}</span>}</span>;
}

export function useToolchainStatus(): ToolchainStatus | null {
  const [status, setStatus] = useState<ToolchainStatus | null>(null);
  useEffect(() => {
    const refresh = () => { void ipc.toolchainStatus().then(setStatus).catch(() => setStatus(null)); };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, []);
  return status;
}

function chipOk(tool: HelperTool, status: ToolchainStatus | null): boolean | null {
  if (!status) return null;
  switch (tool.key) {
    case 'repowise':
      return status.repowise.installed;
    case 'playwright':
    case 'tastelab':
    case 'affectui':
      return null;
    case 'superpowers':
      return status.plugins.superpowers;
    // The skill entry key ('uiux') is its i18n prefix; the status field is longer.
    case 'uiux':
      return status.skills.uiuxProMax;
    default:
      return status.skills[tool.key as keyof ToolchainStatus['skills']];
  }
}

function chipStatus(tool: HelperTool, status: ToolchainStatus | null, t: (key: string, vars?: Record<string, unknown>) => string): { ok: boolean | null; label: string } {
  const ok = chipOk(tool, status);
  if (ok == null || (!ok && tool.key !== 'repowise')) return { ok: null, label: t('detectionUnknown') };
  switch (tool.key) {
    case 'repowise':
      return ok
        ? { ok: true, label: t('repoInstalled', { version: status!.repowise.version ?? '?' }) }
        : { ok: false, label: t('repoMissing') };
    case 'playwright': {
      const list = [status!.browsers.edge && 'Edge', status!.browsers.chrome && 'Chrome'].filter(Boolean).join(', ');
      return list ? { ok: true, label: t('browsersFound', { list }) } : { ok: false, label: t('browsersMissing') };
    }
    case 'dsh':
      return { ok: null, label: t('dshDetectionHint') };
    default:
      return { ok, label: t(ok ? 'installed' : 'notInstalled') };
  }
}

function ToolRow({ tool, status }: { tool: HelperTool; status: ToolchainStatus | null }) {
  const { t, i18n } = useTranslation('tools');
  const { articles } = useCatalog();
  const [error, setError] = useState<unknown>(null);
  const article = articles.find(item => item.id === tool.id);
  const found = chipStatus(tool, status, t);
  const install = helperInstall[tool.id];
  const logo = tool.key === 'playwright' ? playwrightLogo : tool.key === 'ponytail' ? ponytailLogo : null;
  return <article className="vh-tool-tile">
    <details className="vh-helper-details">
      <summary className="vh-tool-row">
        {logo ? <img className="vh-helper-logo" src={logo} alt="" width={24} height={24} /> : <tool.Icon size={24} aria-hidden="true" />}
        <div className="min-w-0">
          <h3 className="font-semibold"><bdi>{t(`${tool.key}Name`)}</bdi> <HelperTags kind={HELPER_TOOLS.some(item => item.id === tool.id) ? 'tool' : SKILL_TOOLS.some(item => item.id === tool.id) ? 'skill' : 'plugin'} id={tool.id} /></h3>
          <p className="text-sm text-muted">{t(`${tool.key}Summary`)}</p>
          <p className={`vh-helper-status ${found.ok === true ? 'is-installed' : found.ok === false ? 'is-missing' : 'is-unknown'}`}>{found.label}</p>
          {tool.key === 'hindsight' && <p className="text-xs text-muted">{t('hindsightDetectionHint')}</p>}
        </div>
      </summary>
      <div className="vh-helper-detail-body">
        {tool.key === 'affectui' && <>
          <p>{t('affectuiDetails')}</p>
          <Button size="sm" onClick={() => void openUrl('https://www.affectui.com').catch(setError)}>{t('affectuiBrowse')}</Button>
          <p>{t('affectuiConnect')}</p>
          <div className="vh-inventory-command"><code dir="ltr">{'claude mcp add --transport http affectui https://www.affectui.com/api/mcp'}</code><CopyButton text="claude mcp add --transport http affectui https://www.affectui.com/api/mcp" /><RunTerminalButton command="claude mcp add --transport http affectui https://www.affectui.com/api/mcp" /></div>
        </>}
        {tool.key === 'tastelab' && <>
          <p>{t('tastelabInstall')}</p>
          <Button size="sm" onClick={() => void openUrl('https://github.com/PostHog/tastelab/releases').catch(setError)}>{t('tastelabReleases')}</Button>
          <p>{t('tastelabConnect')}</p>
          {['codex mcp add tastelab -- tastelab mcp', 'claude mcp add --transport stdio tastelab -- tastelab mcp'].map(command => <div key={command} className="vh-inventory-command"><code dir="ltr">{command}</code><CopyButton text={command} /><RunTerminalButton command={command} /></div>)}
          <p>{t('tastelabOtherClients')}</p>
        </>}
        {install?.command && <div className="vh-inventory-command"><code dir="ltr">{install.command}</code><CopyButton text={install.command} /></div>}
        {install?.hostCommand && <div className="vh-inventory-command"><code dir="ltr">{install.hostCommand}</code><CopyButton text={install.hostCommand} /></div>}
        {install?.source && <Button size="sm" onClick={() => void openUrl(install.source).catch(setError)}>{t('helperSource')}</Button>}
        {article && <MarkdownContent source={contentText(article.body, contentLanguage(i18n.language))} onError={setError} />}
        {error != null && <ErrorNotice error={error} />}
      </div>
    </details>
    <div className="vh-tool-inline-actions">
      {install?.command && <RunTerminalButton command={install.command} projectTitle={install.project ? t(`${tool.key}Name`) : undefined} />}
    </div>
  </article>;
}

const allHelpers = [...HELPER_TOOLS, ...SKILL_TOOLS, ...PLUGIN_TOOLS];
const knownIds = new Set<string>(allHelpers.map(tool => tool.id));
const catalogHelpers = (extensions as LearningTutorial[]).filter(tool =>
  (tool.kind === 'skill' || tool.kind === 'plugin') && !knownIds.has(tool.id));

function CatalogHelperCard({ tool, status }: { tool: LearningTutorial; status: ToolchainStatus | null }) {
  const { t, i18n } = useTranslation('tools');
  const [error, setError] = useState<unknown>(null);
  const language = contentLanguage(i18n.language);
  const guidePath = `/helpers?category=${catalogGroup(tool)}&tool=${encodeURIComponent(tool.id)}`;
  const command = helperInstall[tool.id]?.command;
  const hosts = status?.personalSkills?.[tool.id] ?? [];
  const emilHosts = status?.emilHosts ?? [];
  const installed = tool.id === 'emil-skills' ? emilHosts.length > 0 : hosts.length > 0;
  const statusLabel = tool.id === 'emil-skills' && installed
    ? t('emilPartial', { hosts: emilHosts.join(', ') })
    : installed ? t('skillDetected', { hosts: hosts.join(', ') }) : t('detectionUnknown');
  const identity = <>
    <Wrench size={24} aria-hidden="true" />
    <div><h3 className="font-semibold"><bdi>{tool.name}</bdi> <HelperTags kind={tool.kind === 'plugin' ? 'plugin' : 'skill'} id={tool.id} /></h3><p className="text-sm text-muted">{contentText(tool.summary, language)}</p><p className={`vh-helper-status ${installed && tool.id !== 'emil-skills' ? 'is-installed' : 'is-unknown'}`}>{statusLabel}</p></div>
  </>;
  return <article className="vh-tool-tile">
    <details className="vh-helper-details">
      <summary className="vh-tool-row">{identity}</summary>
      <div className="vh-helper-detail-body">
        <p>{contentText(tool.compatibility, language)}</p>
        <p>{contentText(tool.prerequisites, language)}</p>
        <p className="whitespace-pre-wrap">{contentText(tool.install, language)}</p>
        {command && <div className="vh-inventory-command"><code dir="ltr">{command}</code><CopyButton text={command} /></div>}
        {helperInstall[tool.id]?.hostCommand && <div className="vh-inventory-command"><code dir="ltr">{helperInstall[tool.id]!.hostCommand}</code><CopyButton text={helperInstall[tool.id]!.hostCommand!} /></div>}
        {tool.id === 'emil-skills' && <div className="vh-inventory-command"><code dir="ltr">{'/plugin marketplace add emilkowalski/skills\n/plugin install emil@emilkowalski'}</code><CopyButton text={'/plugin marketplace add emilkowalski/skills\n/plugin install emil@emilkowalski'} /></div>}
        <p>{contentText(tool.use, language)}</p>
        {tool.id === 'emil-skills' && <Button size="sm" onClick={() => void openUrl('https://aiforui.dev/skills').catch(setError)}>aiforui.dev/skills</Button>}
        <p>{contentText(tool.troubleshoot, language)}</p>
        <Link to={guidePath}>{t('helperSetup')}</Link>
      </div>
    </details>
    <div className="vh-tool-inline-actions">
      {command ? <RunTerminalButton command={command} projectTitle={helperInstall[tool.id]?.project ? tool.name : undefined} /> : <Link to={guidePath} aria-label={`${tool.name} ${t('helperSetup')}`}>{t('helperSetup')}</Link>}
      <Button size="sm" onClick={() => void openUrl(helperInstall[tool.id]?.source ?? tool.source).then(() => setError(null)).catch(setError)}>{t('helperSource')}</Button>
      {error != null && <ErrorNotice error={error} />}
    </div>
  </article>;
}

export function HelperCatalogGuide({ id }: { id: string }) {
  const { t, i18n } = useTranslation('tools');
  const [error, setError] = useState<unknown>(null);
  const tool = catalogHelpers.find(item => item.id === id);
  if (!tool) return <EmptyState title={t('helperNotFound')} />;
  const lang = contentLanguage(i18n.language);
  const command = helperInstall[tool.id]?.command;
  return <section className="vh-card space-y-4">
    <h2 className="text-xl font-bold"><bdi>{tool.name}</bdi></h2>
    <p>{contentText(tool.summary, lang)}</p>
    <p>{contentText(tool.compatibility, lang)}</p>
    <p>{contentText(tool.prerequisites, lang)}</p>
    <h3 className="font-bold">{t('helperSetup')}</h3>
    <p className="whitespace-pre-wrap" dir={lang === 'fa' ? 'rtl' : 'ltr'}>{contentText(tool.install, lang)}</p>
    {command && <div className="vh-inventory-command"><code dir="ltr">{command}</code><CopyButton text={command} /><RunTerminalButton command={command} projectTitle={helperInstall[tool.id]?.project ? tool.name : undefined} /></div>}
    <p>{contentText(tool.use, lang)}</p>
    <p>{contentText(tool.troubleshoot, lang)}</p>
    <Button size="sm" onClick={() => void openUrl(helperInstall[tool.id]?.source ?? tool.source).catch(setError)}>{t('helperSource')}</Button>
    {error != null && <ErrorNotice error={error} />}
  </section>;
}

export function ToolCards({ status, category }: { status: ToolchainStatus | null; category: HelperCategory }) {
  const selected = allHelpers.filter(tool => helperGroups[tool.id] === category);
  return <div className="vh-tool-tiles vh-helper-list">
    {selected.map(tool => <ToolRow key={tool.id} tool={tool} status={status} />)}
    {catalogHelpers.filter(tool => catalogGroup(tool) === category).map(tool => <CatalogHelperCard key={tool.id} tool={tool} status={status} />)}
  </div>;
}
