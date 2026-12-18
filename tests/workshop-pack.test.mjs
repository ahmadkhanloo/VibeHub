import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import test from 'node:test';

const archivePath = new URL('../apps/desktop/public/tutorials/workshop-starter-pack.zip', import.meta.url);

function readZip(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 65535); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  assert.ok(eocd >= 0, 'ZIP end-of-central-directory record not found');
  const count = buffer.readUInt16LE(eocd + 10);
  let cursor = buffer.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let index = 0; index < count; index++) {
    assert.equal(buffer.readUInt32LE(cursor), 0x02014b50, 'Bad central directory entry');
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    cursor += 46 + nameLength + extraLength + commentLength;
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const raw = buffer.subarray(dataStart, dataStart + compressedSize);
    const data = method === 0 ? raw : inflateRawSync(raw);
    files.set(name, data);
  }
  return files;
}

test('the offline starter pack has staged projects, local fonts, images and run instructions', async () => {
  const files = readZip(await readFile(archivePath));
  assert.ok(files.size >= 170, `expected at least 170 entries, got ${files.size}`);
  const projects = new Set([...files.keys()].filter(name => name.startsWith('projects/')).map(name => name.split('/')[1]));
  assert.equal(projects.size, 18, 'all 18 path projects should be in the pack');
  for (const slug of projects) {
    for (const required of ['README.fa.md', 'STAGES-FA.md', '00-start/', '01-interface/', '02-behaviour/', '03-complete/', 'broken/', 'solution/']) {
      const hit = required.endsWith('/')
        ? [...files.keys()].some(name => name.startsWith(`projects/${slug}/${required}`))
        : files.has(`projects/${slug}/${required}`);
      assert.ok(hit, `${slug} is missing ${required}`);
    }
  }
  for (const legacy of ['tasks', 'calculator', 'expenses']) {
    const readme = files.get(`projects/${legacy}/README.fa.md`)?.toString('utf8') ?? '';
    assert.match(readme, /## آزمون قبولی/, `${legacy} needs an acceptance test`);
    assert.match(readme, /به اینترنت یا حساب نیاز نیست/, `${legacy} needs local run steps`);
    assert.match(readme, /پوشهٔ assets را کنار فایل نگه دار/, `${legacy} needs local asset instructions`);
  }
  const start = files.get('START-FA.md')?.toString('utf8') ?? '';
  assert.match(start, /بدون اینترنت/);
  assert.match(start, /۱۸ پروژه/);
  const index = files.get('index.html')?.toString('utf8') ?? '';
  assert.match(index, /assets\/guide\.webp/);
  assert.match(index, /بدون اینترنت باز می‌شوند/);
  assert.match(index, /به اتصال و حساب نیاز دارد/);
  assert.doesNotMatch(index, /(?:src|href)=["']https?:\/\//i);
  const guideImage = files.get('assets/guide.webp');
  assert.ok(guideImage, 'guide image should be inside the pack');
  assert.equal(guideImage.toString('ascii', 0, 4), 'RIFF');
  assert.equal(guideImage.toString('ascii', 8, 12), 'WEBP');
  for (const asset of ['assets/Vazirmatn-Regular.woff2', 'assets/Vazirmatn-Bold.woff2', 'assets/OFL.txt', 'assets/theme.css']) {
    assert.ok(files.has(asset), `missing local asset ${asset}`);
  }
});

test('the offline starter pack contains no private keys, tokens or personal paths', async () => {
  const files = readZip(await readFile(archivePath));
  const patterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /\bsk-[A-Za-z0-9_-]{20,}\b/,
    /\bghp_[A-Za-z0-9]{20,}\b/,
    /C:\\Users\\[^\\\s]+/i,
    /\/Users\/[A-Za-z0-9._-]+\//,
  ];
  for (const [name, data] of files) {
    assert.ok(!/(^|\/)\.env(?:\.local)?$/.test(name), `private env file in pack: ${name}`);
    if (!/\.(html|md|css|json|txt)$/i.test(name)) continue;
    const text = data.toString('utf8');
    for (const pattern of patterns) {
      assert.doesNotMatch(text, pattern, `${name} matched ${pattern}`);
    }
  }
});
