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
import { Button, EmptyState, ErrorNotice } from './ui';
import { useCatalog } from '@/lib/catalog';
import { contentLanguage, contentText } from '@/lib/content-language';

const HELPER_TOOLS = [
  { id: 'playwright', key: 'playwright', Icon: FlaskConical },
  { id: 'repowise', key: 'repowise', Icon: Radar },
  { id: 'hindsight', key: 'hindsight', Icon: Brain },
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
  playwright: 'testing', repowise: 'projects', hindsight: 'projects',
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
  useEffect(() => { void ipc.toolchainStatus().then(setStatus).catch(() => setStatus(null)); }, []);
  return status;
}

function chipOk(tool: HelperTool, status: ToolchainStatus | null): boolean | null {
  if (!status) return null;
  switch (tool.key) {
    case 'repowise':
      return status.repowise.installed;
    case 'playwright':
      return Boolean(status.browsers.edge || status.browsers.chrome);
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
  if (ok === null) return { ok: null, label: '' };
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
  const { t } = useTranslation(['tools']);
  const found = chipStatus(tool, status, t);
  const logo = tool.key === 'playwright' ? playwrightLogo : tool.key === 'ponytail' ? ponytailLogo : null;
  return (
    <article className="vh-tool-tile"><Link className="vh-tool-row" to={'/learning/' + tool.id} aria-label={t(`${tool.key}Name`)} aria-describedby={`tool-copy-${tool.id}`}>
      {logo ? <img className="vh-helper-logo" src={logo} alt="" width={24} height={24} /> : <tool.Icon size={24} aria-hidden="true" />}
      <div className="min-w-0">
        <h3 className="font-semibold"><bdi>{t(`${tool.key}Name`)}</bdi> <HelperTags kind={HELPER_TOOLS.some(item => item.id === tool.id) ? 'tool' : SKILL_TOOLS.some(item => item.id === tool.id) ? 'skill' : 'plugin'} id={tool.id} /></h3>
        <p id={`tool-copy-${tool.id}`} className="text-sm text-muted">{t(`${tool.key}Summary`)}</p>
        <p className="mt-1 text-xs text-muted">{found.label || t('detectionUnknown')}</p>
        {tool.key === 'playwright' && <p className="text-xs text-muted">{t('playwrightDetectionHint')}</p>}
        {tool.key === 'hindsight' && <p className="text-xs text-muted">{t('hindsightDetectionHint')}</p>}
      </div>
    </Link>
      <div className="vh-tool-inline-actions"><Link className="vh-link" to={'/learning/' + tool.id}>{t('usageGuide')}</Link></div>
    </article>
  );
}

const allHelpers = [...HELPER_TOOLS, ...SKILL_TOOLS, ...PLUGIN_TOOLS];
const knownIds = new Set<string>(allHelpers.map(tool => tool.id));
const catalogHelpers = (extensions as LearningTutorial[]).filter(tool =>
  (tool.kind === 'skill' || tool.kind === 'plugin') && !knownIds.has(tool.id));

function CatalogHelperCard({ tool, hasGuide }: { tool: LearningTutorial; hasGuide: boolean }) {
  const { t, i18n } = useTranslation('tools');
  const [error, setError] = useState<unknown>(null);
  const language = contentLanguage(i18n.language);
  const guidePath = hasGuide ? '/learning/' + tool.id : `/helpers?category=${catalogGroup(tool)}&tool=${encodeURIComponent(tool.id)}`;
  const identity = <>
    <Wrench size={24} aria-hidden="true" />
    <div><h3 className="font-semibold"><bdi>{tool.name}</bdi> <HelperTags kind={tool.kind === 'plugin' ? 'plugin' : 'skill'} id={tool.id} /></h3><p className="text-sm text-muted">{contentText(tool.summary, language)}</p></div>
  </>;
  return <article className="vh-tool-tile">
    <Link className="vh-tool-row" to={guidePath}>{identity}</Link>
    <div className="vh-tool-inline-actions">
      <Link className="vh-link" to={guidePath}>{t('usageGuide')}</Link>
      <Button size="sm" onClick={() => void openUrl(tool.source).then(() => setError(null)).catch(setError)}>{t('helperSource')}</Button>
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
  return <section className="vh-card space-y-4">
    <h2 className="text-xl font-bold"><bdi>{tool.name}</bdi></h2>
    <p>{contentText(tool.summary, lang)}</p>
    <h3 className="font-bold">{t('helperSetup')}</h3>
    <p className="whitespace-pre-wrap" dir={lang === 'fa' ? 'rtl' : 'ltr'}>{contentText(tool.install, lang)}</p>
    <Button size="sm" onClick={() => void openUrl(tool.source).catch(setError)}>{t('helperSource')}</Button>
    {error != null && <ErrorNotice error={error} />}
  </section>;
}

export function ToolCards({ status, category }: { status: ToolchainStatus | null; category: HelperCategory }) {
  const { t } = useTranslation('tools');
  const { articles } = useCatalog();
  const guides = new Set(articles.map(article => article.id));
  const selected = allHelpers.filter(tool => helperGroups[tool.id] === category);
  const showSpecKit = category === 'projects';
  return <div className="vh-tool-tiles vh-helper-list">
    {selected.map(tool => <ToolRow key={tool.id} tool={tool} status={status} />)}
    {showSpecKit && <article className="vh-tool-tile"><Link className="vh-tool-row" to="/learning/spec-kit?view=reference">
      <ClipboardList size={24} aria-hidden="true" />
      <div><h3 className="font-semibold">Spec Kit <HelperTags kind="tool" id="spec-kit" /></h3><p className="text-sm text-muted">{t('specKitSummary')}</p><p className="text-xs text-muted">{t('detectionUnknown')}</p></div>
    </Link>
      <div className="vh-tool-inline-actions"><Link className="vh-link" to="/learning/spec-kit?view=reference">{t('usageGuide')}</Link></div>
    </article>}
    {catalogHelpers.filter(tool => catalogGroup(tool) === category).map(tool => <CatalogHelperCard key={tool.id} tool={tool} hasGuide={guides.has(tool.id)} />)}
  </div>;
}
