import http from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const HOST = process.env.VIBEHUB_LAB_HOST || '127.0.0.1';
const PORT = Number(process.env.VIBEHUB_LAB_PORT || 47831);
const APP_ROOT = process.env.VIBEHUB_LAB_APPS_ROOT || 'C:/Users/Mak/AppData/Local/VibeHub/apps';
const STATE_FILE = process.env.VIBEHUB_LAB_STATE_FILE || join(process.env.LOCALAPPDATA || process.env.TEMP || '.', 'VibeHub', 'lab-accounts.json');
const MAX_BODY_BYTES = 64 * 1024;
const VERSION = '1';

export const APP_DEFINITIONS = Object.freeze({
  zcode: { name: 'ZCode', launcher: 'ZCode/launch.vbs', rtl: true },
  qoder: { name: 'Qoder', launcher: 'Qoder/launch.vbs', rtl: true },
  opencode: { name: 'OpenCode', launcher: 'OpenCode/launch.vbs', rtl: true },
  minimax: { name: 'MiniMax Code', launcher: 'MiniMax/launch.vbs', rtl: true },
  cursor: { name: 'Cursor', launcher: null, rtl: true },
});

const SECRET_FIELD = /(?:token|secret|password|cookie|credential|session|api[_-]?key|access[_-]?key)/i;

function emptyState() {
  return { schemaVersion: 1, activeAccountId: null, accounts: [] };
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeQuota(value) {
  if (!value || typeof value !== 'object') return null;
  const total = finiteNumber(value.total);
  const remaining = finiteNumber(value.remaining);
  if (total === null || total <= 0 || remaining === null || remaining < 0 || remaining > total) return null;
  return {
    remaining,
    total,
    unit: typeof value.unit === 'string' && value.unit.trim() ? value.unit.trim().slice(0, 32) : 'units',
    resetAt: typeof value.resetAt === 'string' && value.resetAt.trim() ? value.resetAt.trim().slice(0, 80) : null,
    checkedAt: typeof value.checkedAt === 'number' ? value.checkedAt : Date.now(),
    source: 'manual-preview',
    verified: false,
  };
}

function normalizeAccount(value) {
  if (!value || typeof value !== 'object') return null;
  const id = typeof value.id === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/i.test(value.id) ? value.id : null;
  const name = typeof value.name === 'string' ? value.name.trim().slice(0, 100) : '';
  if (!id || !name) return null;
  return {
    id,
    name,
    provider: typeof value.provider === 'string' && value.provider.trim() ? value.provider.trim().slice(0, 60) : 'local',
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : Date.now(),
    quota: normalizeQuota(value.quota),
  };
}

async function loadState(file) {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    const accounts = Array.isArray(parsed.accounts) ? parsed.accounts.map(normalizeAccount).filter(Boolean) : [];
    const activeAccountId = accounts.some((account) => account.id === parsed.activeAccountId) ? parsed.activeAccountId : (accounts[0]?.id || null);
    return { schemaVersion: 1, activeAccountId, accounts };
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn(`VibeHub Lab ignored invalid account state: ${error.message}`);
    return emptyState();
  }
}

async function saveState(file, state) {
  await mkdir(dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  // Windows can briefly lock a newly written file. Never unlink the last good state.
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(temporary, file);
      return;
    } catch (error) {
      if (process.platform !== 'win32' || !['EPERM', 'EBUSY'].includes(error.code) || attempt >= 4) throw error;
      await delay(25 * 2 ** attempt);
    }
  }
}

function publicAccount(account, activeAccountId) {
  return { ...account, active: account.id === activeAccountId };
}

function rejectSecrets(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const forbidden = Object.keys(input).find((key) => SECRET_FIELD.test(key));
  return forbidden ? `secretField:${forbidden}` : null;
}

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': 'http://tauri.localhost',
    'access-control-allow-headers': 'content-type, x-vibehub-lab-token',
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        reject(Object.assign(new Error('request body too large'), { code: 'tooLarge' }));
        return;
      }
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolveBody({});
      try { resolveBody(JSON.parse(data)); } catch { reject(Object.assign(new Error('invalid JSON'), { code: 'invalidJson' })); }
    });
    req.on('error', reject);
  });
}

function resolveLauncher(app, appRoot) {
  if (!app.launcher) return null;
  return isAbsolute(app.launcher) ? app.launcher : join(appRoot, app.launcher);
}

async function launch(app, appRoot, rtl) {
  const launcher = resolveLauncher(app, appRoot);
  if (!launcher || !existsSync(launcher)) return { ok: false, code: 'notAvailable' };
  try {
    const child = spawn('wscript.exe', [launcher, ...(rtl ? ['/rtl'] : [])], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    await new Promise((resolveSpawn, rejectSpawn) => {
      child.once('spawn', resolveSpawn);
      child.once('error', rejectSpawn);
    });
    child.unref();
    return { ok: true, mode: rtl ? 'rtl' : 'normal', name: app.name };
  } catch (error) {
    return { ok: false, code: 'launchFailed', detail: error instanceof Error ? error.message : String(error) };
  }
}

function createAccount(input) {
  return {
    id: `account-${randomUUID().replaceAll('-', '').slice(0, 16)}`,
    name: input.name.trim().slice(0, 100),
    provider: typeof input.provider === 'string' && input.provider.trim() ? input.provider.trim().slice(0, 60) : 'local',
    createdAt: Date.now(),
    quota: normalizeQuota(input.quota),
  };
}

/** Start the loopback bridge. The returned server is injectable for tests. */
export async function startBridge({ host = HOST, port = PORT, stateFile = STATE_FILE, appRoot = APP_ROOT, apps = APP_DEFINITIONS } = {}) {
  const state = await loadState(stateFile);
  let writeQueue = Promise.resolve();
  const persist = () => {
    writeQueue = writeQueue.then(() => saveState(stateFile, state));
    return writeQueue;
  };
  const request = async (method, pathname, input = {}) => {
    if (method === 'OPTIONS') return { status: 204, body: {} };
    if (pathname === '/health' && method === 'GET') {
      return { status: 200, body: {
          ok: true,
          service: 'vibehub-lab-bridge',
          version: VERSION,
          capabilities: { catalog: true, launch: true, accountMetadata: true, quotaPreview: true },
          liveAccounts: false,
          liveQuota: false,
        } };
    }
    if (pathname === '/catalog/apps' && method === 'GET') {
      const catalog = Object.entries(apps).map(([id, app]) => {
          const launcher = resolveLauncher(app, appRoot);
          const installed = Boolean(launcher && existsSync(launcher));
          return { id, name: app.name, rtl: Boolean(app.rtl), installed, status: launcher ? (installed ? 'available' : 'notInstalled') : 'unknown' };
        });
      return { status: 200, body: { schemaVersion: 1, apps: catalog } };
    }
    if (pathname === '/accounts/summary' && method === 'GET') {
      return { status: 200, body: {
          schemaVersion: 1,
          mode: 'metadata-only',
          live: false,
          quota: 'preview-only',
          note: 'Only local account labels and manually entered preview quota are stored; credentials and session files are never read.',
          activeAccountId: state.activeAccountId,
          accounts: state.accounts.map((account) => publicAccount(account, state.activeAccountId)),
        } };
    }
    if (pathname === '/accounts' && method === 'POST') {
      const secret = rejectSecrets(input);
      if (secret) return { status: 400, body: { ok: false, code: 'secretsNotAccepted', field: secret.slice('secretField:'.length) } };
      if (typeof input.name !== 'string' || !input.name.trim()) return { status: 400, body: { ok: false, code: 'nameRequired' } };
      const account = createAccount(input);
      state.accounts.push(account);
      if (!state.activeAccountId) state.activeAccountId = account.id;
      await persist();
      return { status: 201, body: { ok: true, account: publicAccount(account, state.activeAccountId) } };
    }
    const accountMatch = pathname.match(/^\/accounts\/([a-z0-9-]+)(?:\/(switch|quota-preview|quota-refresh))?$/i);
    if (accountMatch) {
      const [, id, action] = accountMatch;
      const account = state.accounts.find((candidate) => candidate.id === id);
      if (!account) return { status: 404, body: { ok: false, code: 'accountNotFound' } };
      if (method === 'POST' && action === 'switch') {
        state.activeAccountId = id;
        await persist();
        return { status: 200, body: { ok: true, activeAccountId: id, account: publicAccount(account, id) } };
      }
      if (method === 'POST' && action === 'quota-preview') {
        const secret = rejectSecrets(input);
        if (secret) return { status: 400, body: { ok: false, code: 'secretsNotAccepted', field: secret.slice('secretField:'.length) } };
        const quota = normalizeQuota(input);
        if (!quota) return { status: 400, body: { ok: false, code: 'invalidQuota' } };
        account.quota = quota;
        await persist();
        return { status: 200, body: { ok: true, live: false, quota: account.quota, account: publicAccount(account, state.activeAccountId) } };
      }
      if (method === 'POST' && action === 'quota-refresh') {
        return { status: 409, body: { ok: false, code: 'liveQuotaUnavailable', live: false, message: 'This lab cannot query provider quota.' } };
      }
      if (method === 'DELETE' && !action) {
        state.accounts = state.accounts.filter((candidate) => candidate.id !== id);
        if (state.activeAccountId === id) state.activeAccountId = state.accounts[0]?.id || null;
        await persist();
        return { status: 200, body: { ok: true, activeAccountId: state.activeAccountId } };
      }
    }
    const match = pathname.match(/^\/apps\/([a-z0-9-]+)\/(launch|rtl)$/i);
    if (match && method === 'POST') {
      const app = apps[match[1]];
      if (!app) return { status: 404, body: { ok: false, code: 'unknownApp' } };
      return { status: 200, body: await launch(app, appRoot, match[2] === 'rtl') };
    }
    return { status: 404, body: { ok: false, code: 'notFound' } };
  };
  const server = http.createServer(async (req, res) => {
    try {
      const origin = req.headers.origin;
      if (origin && origin !== 'http://tauri.localhost') return send(res, 403, { ok: false, code: 'originDenied' });
      const hostname = new URL(`http://${req.headers.host || ''}`).hostname;
      if (hostname !== '127.0.0.1' && hostname !== 'localhost') return send(res, 403, { ok: false, code: 'hostDenied' });
      const url = new URL(req.url || '/', `http://${host}:${port}`);
      const input = req.method === 'POST' ? await readBody(req) : {};
      const result = await request(req.method || 'GET', url.pathname, input);
      return send(res, result.status, result.body);
    } catch (error) {
      const code = error?.code === 'invalidJson' ? 'invalidJson' : error?.code === 'tooLarge' ? 'requestTooLarge' : 'bridgeError';
      return send(res, 400, { ok: false, code });
    }
  });
  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, host, resolveListen);
  });
  return { server, state, stateFile, request };
}

const invokedPath = process.argv[1] && resolve(process.argv[1]);
if (invokedPath && fileURLToPath(import.meta.url) === invokedPath) {
  startBridge().then(({ server }) => {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : PORT;
    console.log(`VibeHub Lab Bridge listening on http://${HOST}:${actualPort}`);
  }).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
