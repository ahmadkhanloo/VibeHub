import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { startBridge } from '../experimental/ccgui-vibehub/bridge.mjs';

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'vibehub-ccgui-'));
  const appRoot = join(root, 'apps');
  await mkdir(join(appRoot, 'ZCode'), { recursive: true });
  await writeFile(join(appRoot, 'ZCode', 'launch.vbs'), 'fixture');
  const bridge = await startBridge({ port: 0, appRoot, stateFile: join(root, 'state', 'accounts.json') });
  return { root, bridge };
}

async function closeFixture({ root, bridge }) {
  await new Promise((resolve) => bridge.server.close(resolve));
  await rm(root, { recursive: true, force: true });
}

async function json(fixtureState, path, options = {}) {
  const input = options.body ? JSON.parse(options.body) : {};
  const result = await fixtureState.bridge.request(options.method || 'GET', path, input);
  return { response: { status: result.status }, body: result.body };
}

test('CC GUI bridge reports capabilities and catalog without requiring a live app', async () => {
  const fixtureState = await fixture();
  try {
    const health = await json(fixtureState, '/health');
    assert.equal(health.response.status, 200);
    assert.equal(health.body.liveAccounts, false);
    assert.equal(health.body.liveQuota, false);
    assert.equal(health.body.capabilities.quotaPreview, true);

    const catalog = await json(fixtureState, '/catalog/apps');
    assert.equal(catalog.response.status, 200);
    assert.equal(catalog.body.apps.find((app) => app.id === 'zcode').status, 'available');
    assert.equal(catalog.body.apps.find((app) => app.id === 'cursor').status, 'unknown');
  } finally {
    await closeFixture(fixtureState);
  }
});

test('account metadata supports add, switch, quota preview, delete and atomic persistence', async () => {
  const fixtureState = await fixture();
  try {
    const first = await json(fixtureState, '/accounts', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Research', provider: 'fixture', quota: { remaining: 8, total: 10, unit: 'credits' } }),
    });
    assert.equal(first.response.status, 201);
    const firstId = first.body.account.id;
    assert.equal(first.body.account.active, true);
    assert.equal(first.body.account.quota.verified, false);

    const second = await json(fixtureState, '/accounts', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Writing', provider: 'fixture' }),
    });
    const secondId = second.body.account.id;
    assert.notEqual(firstId, secondId);

    const switched = await json(fixtureState, `/accounts/${secondId}/switch`, { method: 'POST' });
    assert.equal(switched.body.activeAccountId, secondId);
    const preview = await json(fixtureState, `/accounts/${secondId}/quota-preview`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ remaining: 2, total: 5, unit: 'requests', resetAt: '2026-12-05T00:00:00Z' }),
    });
    assert.equal(preview.body.quota.source, 'manual-preview');
    assert.equal(preview.body.quota.verified, false);

    const refresh = await json(fixtureState, `/accounts/${secondId}/quota-refresh`, { method: 'POST' });
    assert.equal(refresh.response.status, 409);
    assert.equal(refresh.body.code, 'liveQuotaUnavailable');

    const deleted = await json(fixtureState, `/accounts/${secondId}`, { method: 'DELETE' });
    assert.equal(deleted.body.activeAccountId, firstId);
    const summary = await json(fixtureState, '/accounts/summary');
    assert.equal(summary.body.accounts.length, 1);
    assert.equal(summary.body.activeAccountId, firstId);
    assert.equal(summary.body.mode, 'metadata-only');

    const stored = JSON.parse(await readFile(join(fixtureState.root, 'state', 'accounts.json'), 'utf8'));
    assert.equal(stored.accounts.length, 1);
    assert.equal(JSON.stringify(stored).includes('token'), false);
  } finally {
    await closeFixture(fixtureState);
  }
});

test('bridge rejects credential-shaped fields and malformed quota values', async () => {
  const fixtureState = await fixture();
  try {
    const secret = await json(fixtureState, '/accounts', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Unsafe', token: 'must-not-be-stored' }),
    });
    assert.equal(secret.response.status, 400);
    assert.equal(secret.body.code, 'secretsNotAccepted');

    const account = await json(fixtureState, '/accounts', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Safe' }),
    });
    const badQuota = await json(fixtureState, `/accounts/${account.body.account.id}/quota-preview`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ remaining: 9, total: 5, unit: 'credits' }),
    });
    assert.equal(badQuota.response.status, 400);
    assert.equal(badQuota.body.code, 'invalidQuota');
  } finally {
    await closeFixture(fixtureState);
  }
});

test('CC GUI panel source has bounded requests, refresh cleanup and defensive registration', async () => {
  const source = await readFile(new URL('../experimental/ccgui-vibehub/plugin/main.js', import.meta.url), 'utf8');
  assert.match(source, /ctx\.bridge\.invoke\('plugin_http_request'/);
  assert.match(source, /clearTimeout\(timer\)/);
  assert.match(source, /clearInterval\(timer\)/);
  assert.doesNotMatch(source, /\bfetch\(/);
  assert.match(source, /Promise\.allSettled/);
  assert.match(source, /registerPanelTab/);
  assert.match(source, /registerSettingsSection/);
  assert.match(source, /typeof ctx\.ui\?\.registerPanelTab === 'function'/);
  assert.match(source, /quota-preview/);
  assert.match(source, /method: 'DELETE'/);
  const plugin = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  const calls = [];
  const dispose = plugin.default({ react: { createElement() {} }, ui: {
    registerPanelTab(def) { calls.push(def); return () => calls.push('panel disposed'); },
    registerSettingsSection(def) { calls.push(def); return () => calls.push('settings disposed'); },
  } });
  assert.equal(calls.length, 2);
  dispose();
  assert.deepEqual(calls.slice(2), ['panel disposed', 'settings disposed']);
  const result = await plugin.request({ bridge: { invoke: async (name, args) => {
    assert.equal(name, 'plugin_http_request');
    assert.equal(args.url, 'http://127.0.0.1:47831/health');
    return { status: 200, body: '{"ok":true}' };
  } } }, '/health');
  assert.equal(result.ok, true);
});

test('HTTP bridge accepts loopback and rejects foreign origins and hostnames', async () => {
  const f = await fixture();
  try {
    const port = f.bridge.server.address().port;
    const base = `http://127.0.0.1:${port}`;
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    const origin = await fetch(`${base}/health`, { headers: { origin: 'https://example.com' } });
    assert.equal(origin.status, 403);
    const hostStatus = await new Promise((resolve, reject) => {
      http.get(`${base}/health`, { headers: { host: 'attacker.example' }, agent: false }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
    });
    assert.equal(hostStatus, 403);
  } finally { await closeFixture(f); }
});
