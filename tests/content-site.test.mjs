import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildContentSite, checkCoursePublication } from '../scripts/build-content-site.mjs';

test('the Pages artifact contains the validated feed and bilingual guides without application code', async () => {
  const tempRoot = await mkdtemp(join(tmpdir(), 'vibehub-content-site-'));
  const destination = join(tempRoot, 'vibehub-content-site');
  try {
    await buildContentSite(destination);
    const index = JSON.parse(await readFile(join(destination, 'feed', 'index.json'), 'utf8'));
    const qoderGuide = await readFile(join(destination, 'feed', 'guides', 'qoder', 'fa.md'), 'utf8');

    const reviewGuide = await readFile(join(destination, 'feed', 'guides', 'code-review', 'fa.md'), 'utf8');
    assert.match(reviewGuide, /بازبینی کد/);
    assert.equal(index.schemaVersion, 1);
    assert.match(qoderGuide, /Qoder/);
    const learning = JSON.parse(await readFile(join(destination, 'feed', 'learning', 'extensions.json'), 'utf8'));
    assert.ok(learning.some(item => item.id === 'frontend-design'));
    const articles = JSON.parse(await readFile(join(destination, 'feed', 'learning', 'index.json'), 'utf8'));
    assert.ok(articles.articles.some(item => item.id === 'qoder' && item.body.fa.includes('Qoder')));
    const news = JSON.parse(await readFile(join(destination, 'feed', 'news', 'index.json'), 'utf8'));
    const bundledNews = JSON.parse(await readFile(new URL('../content/news/index.json', import.meta.url), 'utf8'));
    assert.deepEqual(news, bundledNews);
    assert.ok(news.news.some(item => item.appId === 'minimax-code' && item.title.fa && item.title.en));
    await assert.rejects(readFile(join(destination, 'src', 'main.tsx')));
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test('canonical tutorial edits trigger content feed publication', async () => {
  const workflow = await readFile(new URL('../.github/workflows/publish-content.yml', import.meta.url), 'utf8');
  assert.match(workflow, /paths:[\s\S]*?- "docs\/tutorials\/\*\*"/);
});

test('publish an update to old news readers and preserve the independent course',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vh-news-'));
  try{
    await buildContentSite(dir,{tag_name:'v1.2.3',published_at:'2026-12-19T10:00:00Z'});
    const {news}=JSON.parse(await readFile(join(dir,'feed/news/index.json'),'utf8'));
    assert.equal(news[0].id,'vibehub-v1-2-3');
    assert.match(news[0].title.fa,/1.2.3/);
    const course=JSON.parse(await readFile(join(dir,'feed/learning/course.json'),'utf8'));
    const next=structuredClone(course);
    next.levels[0].title.fa+=' تازه';
    assert.throws(()=>checkCoursePublication(course,next),/higher version/);
    next.version++;
    assert.throws(()=>checkCoursePublication(course,next),/translations/);
    next.levels[0].title.en+=' new';
    next.levels[0].title.zh+='新';
    checkCoursePublication(course,next);
  }finally{await rm(dir,{recursive:true,force:true})}
});
