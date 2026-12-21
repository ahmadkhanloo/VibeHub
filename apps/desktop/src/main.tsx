import { StrictMode, lazy, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
  useNavigate,
} from "react-router-dom";
import "@/styles/main.css";
import "@/styles/workbench.css";
import "@/styles/day-night.css";
import "@/styles/wrapped.css";
import i18n from "@/i18n";
import { SettingsProvider } from "@/app/settings";
import { ToolProvider } from "@/app/tool-context";
import { AppShell } from "@/app/shell";
const SearchPage = lazy(async () => ({
  default: (await import("@/features/explore/Search")).SearchPage,
}));
const HomePage = lazy(async () => ({
  default: (await import("@/features/home/Home")).HomePage,
}));
const HelperToolsPage = lazy(async () => ({
  default: (await import("@/features/home/Home")).HelperToolsPage,
}));
const AppDetailsPage = lazy(async () => ({
  default: (await import("@/features/explore/AppDetails")).AppDetailsPage,
}));
const ProxyPage = lazy(async () => ({
  default: (await import("@/features/proxy/Proxy")).ProxyPage,
}));
const ModelsPage = lazy(async () => ({
  default: (await import("@/features/models/Models")).ModelsPage,
}));
const SettingsPage = lazy(async () => ({
  default: (await import("@/features/settings/Settings")).SettingsPage,
}));

const LearningPage = lazy(async () => ({default: (await import('@/features/learning/Learning')).LearningPage}));
const PromptsPage = lazy(async () => ({ default: (await import('@/features/prompts/Prompts')).PromptsPage }));
const WorkshopPage = lazy(async () => ({default: (await import('@/features/workshop/Workshop')).WorkshopPage}));
const Onboarding = lazy(async () => ({default: (await import('@/features/onboarding/Onboarding')).Onboarding}));
const AccountsHubPage = lazy(async () => ({default: (await import('@/features/accounts/AccountsHub')).AccountsHubPage}));

function AppsRoute() {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const category = query.get('category');
  if (category === 'helpers' || category === 'skills' || category === 'plugins') return <Navigate to="/helpers" replace />;
  if (query.get('tab') !== 'terminal' && category !== 'cli') return <HomePage />;
  query.delete('tab');
  return <Navigate to={'/tools' + (query.size ? '?' + query.toString() : '')} replace />;
}
function TerminalToolsRoute() {
  const category = new URLSearchParams(useLocation().search).get('category');
  if (category === 'helpers' || category === 'skills' || category === 'plugins') return <Navigate to="/helpers" replace />;
  return <HomePage terminal />;
}
function LegacyModels() { const { search } = useLocation(); return <Navigate to={"/connections/api" + search} replace />; }
function LegacyGuide() { const { appId } = useParams(); return <Navigate to={`/learning/${appId ?? ''}`} replace />; }
function LegacyTerminal() {
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setTimeout(() => { window.dispatchEvent(new Event('vibehub:open-terminal')); navigate('/', { replace: true }); }, 0);
    return () => window.clearTimeout(timer);
  }, [navigate]);
  return null;
}

function Gate() {
  return (
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route
        element={
          <ToolProvider>
            <AppShell />
          </ToolProvider>
        }
      >
        <Route path="/" element={<AppsRoute />} />
        <Route path="/tools" element={<TerminalToolsRoute />} />
        <Route path="/terminal" element={<LegacyTerminal />} />
        <Route path="/discover" element={<Navigate to="/?category=desktop&view=available" replace />} />
        <Route path="/offers" element={<Navigate to="/learning" replace />} />
        <Route path="/app/:appId" element={<AppDetailsPage />} />
        <Route path="/app/antigravity" element={<Navigate to="/app/antigravity-ide" replace />} />
        <Route path="/editor/:editorId" element={<Navigate to="/" replace />} />
        <Route path="/my-apps" element={<Navigate to="/" replace />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/connections" element={<Navigate to="/connections/api" replace />} />
        <Route path="/connections/api" element={<ModelsPage />} />
        <Route path="/connections/proxy" element={<ProxyPage />} />
        <Route path="/proxy" element={<Navigate to="/connections/proxy" replace />} />
        <Route
          path="/long-running"
          element={<Navigate to="/learning/long-running" replace />}
        />
        <Route path="/guides" element={<Navigate to="/learning?category=applications" replace />} />
        <Route path="/guides/extensions" element={<Navigate to="/learning?category=skills" replace />} />
        <Route path="/accounts" element={<AccountsHubPage />} />
        <Route path="/helpers" element={<HelperToolsPage />} />
        <Route path="/guides/:appId" element={<LegacyGuide />} />
        <Route path="/learning" element={<LearningPage />} />
        <Route path="/learning/:articleId" element={<LearningPage />} />
        <Route path="/prompts" element={<PromptsPage />} />
        <Route path="/workshop" element={<WorkshopPage />} />
        <Route path="/models" element={<LegacyModels />} />
        <Route path="/doctor" element={<Navigate to="/settings?section=support" replace />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const Router = window.location.hostname === 'tauri.localhost' || window.location.protocol === 'tauri:'
  ? HashRouter
  : BrowserRouter;

async function bootstrap() {
  if (import.meta.env.DEV && import.meta.env.MODE === 'browser' && !('__TAURI_INTERNALS__' in window)) {
    const { installBrowserPreview } = await import('@/dev/browser');
    installBrowserPreview();
  }
  createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SettingsProvider>
      <div className="vh-app-frame">
        <div className="vh-app-content">
          <Router>
            <Suspense
              fallback={
                <div className="p-6" role="status">
                  {i18n.t('common:appName')}…
                </div>
              }
            >
              <Gate />
            </Suspense>
          </Router>
        </div>
      </div>
    </SettingsProvider>
  </StrictMode>,
);
}
void bootstrap();
