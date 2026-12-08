const DEFAULT_BRIDGE = 'http://127.0.0.1:47831';
const REFRESH_MS = 15_000;
const SENSITIVE_KEY = /(?:token|secret|password|cookie|credential|session|api[_-]?key|access[_-]?key)/i;

function bridgeUrl() {
  return globalThis.__VIBEHUB_LAB_BRIDGE__ || DEFAULT_BRIDGE;
}

function parseBody(body) {
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return {};
}

function sanitizeLimits(value, depth = 0) {
  if (depth > 5 || value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return value.slice(0, 160);
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitizeLimits(item, depth + 1));
  if (typeof value !== 'object') return null;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !SENSITIVE_KEY.test(key)).slice(0, 80).map(([key, item]) => [key, sanitizeLimits(item, depth + 1)]));
}

async function request(ctx, path, options = {}) {
  if (!ctx?.bridge?.invoke) throw new Error('CC GUI bridge API is unavailable');
  const timeoutMs = options.timeoutMs || 5_000;
  let timer;
  try {
    const result = await Promise.race([
      ctx.bridge.invoke('plugin_http_request', {
        method: options.method || 'GET',
        url: `${bridgeUrl()}${path}`,
        headers: options.headers,
        body: options.body,
      }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('bridge timeout')), timeoutMs); }),
    ]);
    const body = parseBody(result?.body);
    if (!result || result.status < 200 || result.status >= 300) throw new Error(body.code || `HTTP ${result?.status || 0}`);
    return body;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function makeLabPanel(React, ctx) {
  const h = React.createElement;
  return function LabPanel() {
    const [state, setState] = React.useState({ loading: true, apps: [], accounts: null, health: null, error: null, notice: null, busy: false, lastUpdated: null });
    const refresh = React.useCallback(async () => {
      const results = await Promise.allSettled([
        request(ctx, '/health'),
        request(ctx, '/catalog/apps'),
        request(ctx, '/accounts/summary'),
      ]);
      const [health, catalog, accounts] = results;
      const errors = results.filter((result) => result.status === 'rejected').map((result) => String(result.reason?.message || result.reason));
      setState((previous) => ({
        ...previous,
        loading: false,
        health: health.status === 'fulfilled' ? health.value : previous.health,
        apps: catalog.status === 'fulfilled' ? catalog.value.apps : previous.apps,
        accounts: accounts.status === 'fulfilled' ? accounts.value : previous.accounts,
        error: errors.length ? errors.join(' · ') : null,
        lastUpdated: new Date().toISOString(),
      }));
    }, []);
    const [liveLimits, setLiveLimits] = React.useState({ loading: false, data: null, error: null });
    const readLiveLimits = async () => {
      if (!ctx.limits?.get) {
        setLiveLimits({ loading: false, data: null, error: 'CC GUI limits API is unavailable' });
        return;
      }
      setLiveLimits({ loading: true, data: null, error: null });
      try {
        const result = await ctx.limits.get({ refresh: true });
        setLiveLimits({ loading: false, data: sanitizeLimits(result), error: null });
      } catch (error) {
        setLiveLimits({ loading: false, data: null, error: String(error?.message || error) });
      }
    };
    React.useEffect(() => {
      let disposed = false;
      void refresh();
      const timer = setInterval(() => { if (!disposed) void refresh(); }, REFRESH_MS);
      return () => { disposed = true; clearInterval(timer); };
    }, [refresh]);

    const call = async (path, options, success) => {
      setState((previous) => ({ ...previous, busy: true, notice: null }));
      try {
        const result = await request(ctx, path, options);
        if (result.ok === false) throw new Error(result.code || 'operationFailed');
        setState((previous) => ({ ...previous, notice: success }));
        await refresh();
      } catch (error) {
        setState((previous) => ({ ...previous, error: String(error.message || error) }));
      } finally {
        setState((previous) => ({ ...previous, busy: false }));
      }
    };
    const addAccount = () => {
      const name = globalThis.prompt?.('Account label (no token or password):');
      if (!name?.trim()) return;
      void call('/accounts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: name.trim(), provider: 'local-preview' }) }, 'حساب محلی اضافه شد');
    };
    const setQuotaPreview = (account) => {
      const remainingInput = globalThis.prompt?.('Remaining preview quota:');
      if (remainingInput == null || !remainingInput.trim()) return;
      const totalInput = globalThis.prompt?.('Total preview quota:');
      if (totalInput == null || !totalInput.trim()) return;
      const remaining = Number(remainingInput);
      const total = Number(totalInput);
      if (!Number.isFinite(remaining) || !Number.isFinite(total) || total <= 0 || remaining < 0 || remaining > total) return;
      const unit = globalThis.prompt?.('Quota unit:', account.quota?.unit || 'units') || 'units';
      void call(`/accounts/${account.id}/quota-preview`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ remaining, total, unit }) }, 'سهمیهٔ آزمایشی ثبت شد');
    };
    const accounts = state.accounts?.accounts || [];
    const accountContent = accounts.length
      ? h('div', { className: 'vhlab-grid' }, accounts.map((account) =>
        h('article', { className: `vhlab-card${account.active ? ' is-active' : ''}`, key: account.id },
          h('div', { className: 'vhlab-account-head' },
            h('strong', null, account.name),
            account.active && h('span', { className: 'vhlab-badge' }, 'فعال')),
          h('p', { dir: 'ltr', className: 'vhlab-code' }, `${account.provider} · ${account.id}`),
          account.quota
            ? h('p', null, `سهمیهٔ آزمایشی: ${account.quota.remaining} / ${account.quota.total} ${account.quota.unit}`)
            : h('p', { className: 'vhlab-muted' }, 'سهمیهٔ آزمایشی ثبت نشده است'),
          h('div', { className: 'vhlab-actions' },
            !account.active && h('button', { type: 'button', onClick: () => void call(`/accounts/${account.id}/switch`, { method: 'POST' }, 'حساب فعال تغییر کرد'), disabled: state.busy }, 'فعال‌کردن'),
            h('button', { type: 'button', onClick: () => setQuotaPreview(account), disabled: state.busy }, 'ثبت سهمیهٔ آزمایشی'),
            h('button', { type: 'button', onClick: () => void call(`/accounts/${account.id}/quota-refresh`, { method: 'POST' }, ''), disabled: state.busy }, 'تازه‌سازی سهمیه'),
            h('button', { type: 'button', onClick: () => void call(`/accounts/${account.id}`, { method: 'DELETE' }, 'حساب حذف شد'), disabled: state.busy }, 'حذف')))))
      : h('p', { className: 'vhlab-muted' }, 'هنوز حساب محلی ثبت نشده است.');
    return h('div', { className: 'vhlab', dir: 'rtl', 'data-vibehub-lab': 'panel' },
      h('div', { className: 'vhlab-head' },
        h('div', null, h('h2', null, 'VibeHub Lab'), h('p', null, 'پنل پایدار آزمایش اتصال VibeHub به CC GUI')),
        h('button', { type: 'button', onClick: () => void refresh(), disabled: state.loading || state.busy }, state.loading ? 'در حال بررسی…' : 'تازه‌سازی')),
      h('p', { className: 'vhlab-status', role: state.error ? 'alert' : 'status' }, state.error ? `خطای bridge: ${state.error}` : state.loading ? 'در حال اتصال به bridge…' : `Bridge آماده است · آخرین بررسی: ${state.lastUpdated || '—'}`),
      state.notice && h('p', { className: 'vhlab-notice', role: 'status' }, state.notice),
      h('section', { className: 'vhlab-section', 'aria-labelledby': 'vhlab-apps-title' },
        h('div', { className: 'vhlab-section-head' }, h('h3', { id: 'vhlab-apps-title' }, 'برنامه‌ها'), h('span', { className: 'vhlab-badge' }, `${state.apps.length}`)),
        h('div', { className: 'vhlab-grid' }, state.apps.map((app) => h('article', { className: 'vhlab-card', key: app.id },
          h('strong', { dir: 'ltr' }, app.name),
          h('p', null, `وضعیت: ${app.status} · RTL: ${app.rtl ? 'قابل آزمایش' : 'پشتیبانی نمی‌شود'}`),
          h('div', { className: 'vhlab-actions' },
            h('button', { type: 'button', onClick: () => void call(`/apps/${app.id}/launch`, { method: 'POST' }, 'درخواست اجرای عادی ارسال شد'), disabled: state.busy || app.status === 'notInstalled' }, 'اجرای عادی'),
            h('button', { type: 'button', onClick: () => void call(`/apps/${app.id}/rtl`, { method: 'POST' }, 'درخواست اجرای RTL ارسال شد'), disabled: state.busy || app.status === 'notInstalled' || !app.rtl }, 'اجرای RTL')))))),
      h('section', { className: 'vhlab-section', 'aria-labelledby': 'vhlab-accounts-title' },
        h('div', { className: 'vhlab-section-head' },
          h('h3', { id: 'vhlab-accounts-title' }, 'حساب‌ها و سهمیه'),
          h('div', { className: 'vhlab-actions' },
            h('button', { type: 'button', onClick: addAccount, disabled: state.busy }, 'افزودن حساب محلی'),
            h('button', { type: 'button', onClick: () => void readLiveLimits(), disabled: liveLimits.loading }, liveLimits.loading ? 'در حال خواندن…' : 'خواندن سهمیهٔ واقعی'))),
        h('p', { className: 'vhlab-muted' }, 'این نمونه فقط برچسب حساب و سهمیهٔ دستیِ آزمایشی را نگه می‌دارد؛ token، password و فایل نشست هرگز خوانده یا ذخیره نمی‌شوند.'),
        liveLimits.error && h('p', { className: 'vhlab-status', role: 'alert' }, `خطای سهمیهٔ واقعی: ${liveLimits.error}`),
        liveLimits.data && h('pre', { className: 'vhlab-code vhlab-limit-output', dir: 'ltr' }, JSON.stringify(liveLimits.data, null, 2)),
        accountContent),
      h('p', { className: 'vhlab-footnote' }, `وضعیت: ${state.accounts?.mode || 'unknown'} · quota: ${state.accounts?.quota || 'unknown'} · live: ${state.accounts?.live ? 'yes' : 'no'}`),
    );
  };
}

export default function activate(ctx) {
  const LabPanel = makeLabPanel(ctx.react, ctx);
  const cleanups = [];
  if (typeof ctx.ui?.registerPanelTab === 'function') cleanups.push(ctx.ui.registerPanelTab({ key: 'main', label: () => 'VibeHub Lab', component: LabPanel }));
  if (typeof ctx.ui?.registerSettingsSection === 'function') cleanups.push(ctx.ui.registerSettingsSection({ key: 'main', label: () => 'VibeHub Lab', component: LabPanel }));
  return () => { for (const cleanup of cleanups) if (typeof cleanup === 'function') cleanup(); };
}

export { DEFAULT_BRIDGE, REFRESH_MS, makeLabPanel, request };
