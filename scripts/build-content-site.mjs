import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
import {validateReader} from '../packages/core/src/reader.ts';
import {courseSchema,translationGaps} from '../packages/core/src/course.ts';
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { appManifestSchema, assertNoExecutablePayload, newsFeedSchema, parseLearningIndex } from '../packages/core/src/schemas.ts';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function checkCoursePublication(previous, next) {
  if (isDeepStrictEqual(previous, next)) return;
  if (previous.engine !== next.engine || next.version <= previous.version)
    throw Error('Changed course requires a higher version on the same engine');
  const gaps = translationGaps(previous, next);
  if (gaps.length) throw Error('Review translations: ' + gaps.join(', '));
  for (const old of previous.tools ?? []) {
    if (!next.tools.some(tool => tool.id === old.id)) throw Error('Preserve existing tool ' + old.id);
  }
  const lessons = next.levels.flatMap(level => level.lessons);
  for (const old of previous.levels.flatMap(level => level.lessons)) {
    const current = lessons.find(l => l.id === old.id);
    if (old.practice && !current?.practice) throw Error('Preserve agent practice ' + old.id);
    for (const key of old.includes ?? []) {
      if (!lessons.some(item => item.includes?.includes(key))) throw Error('Preserve topic ' + key);
    }
    if (!current || (old.body && !current.body) || (old.workshop && !current.workshop))
      throw Error('Preserve existing lesson ' + old.id);
  }
  for (const lesson of lessons) {
    if (!lesson.body && !previous.levels.some(level=>level.lessons.some(l=>l.id===lesson.id)))
      throw Error('New lesson requires a standalone body: ' + lesson.id);
  }
}

export async function buildContentSite(destination = join(projectRoot, 'dist-pages'), release, previous) {
  const outputRoot = resolve(destination);
  const feedRoot = join(outputRoot, 'feed');
  const contentRoot = join(projectRoot, 'content');
  const raw = await readFile(join(contentRoot,'learning','course.json'),'utf8');
  if (raw.length > 2000000) throw Error('Course exceeds client storage limit');
  const pack = courseSchema.parse(JSON.parse(raw));
  if (previous) checkCoursePublication(courseSchema.parse(previous), pack);
  await mkdir(feedRoot, { recursive: true });

  for (const name of ['apps', 'providers', 'learning', 'schemas', 'snapshots']) {
    const source = join(contentRoot, name);
    try {
      await cp(source, join(feedRoot, name), { recursive: true, force: true });
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  const book=join(feedRoot,'learning','book');
  const indexBook=JSON.parse(await readFile(join(book,'index.json'),'utf8'));
  const files={},hashes={};
  for(const lang of ['fa','en','zh']){
    if(!indexBook.locales[lang])continue;
    for(const name of await readdir(join(book,lang))){
      const key=lang+'/'+name;
      files[key]=(await readFile(join(book,key),'utf8')).replace(/\r\n/g,'\n');
      hashes[key]=createHash('sha256').update(files[key]).digest('hex');
    }
  }
  const reader=validateReader({index:indexBook,files});
  await writeFile(join(book,'manifest.json'),JSON.stringify({index:reader.index,hashes}));
  await cp(join(contentRoot, 'news'), join(feedRoot, 'news'), { recursive: true, force: true });

  await cp(join(projectRoot, 'docs/tutorials'), join(feedRoot, 'guides'), { recursive: true, force: true });

  const offersSource = join(contentRoot, 'offers');
  const offersTarget = join(feedRoot, 'offers');
  await mkdir(offersTarget, { recursive: true });
  await cp(offersSource, offersTarget, {
    recursive: true,
    force: true,
    filter: (source) => source !== join(offersSource, 'index.json'),
  });
  await copyFile(join(offersSource, 'index.json'), join(feedRoot, 'index.json'));

  const index = JSON.parse(await readFile(join(feedRoot, 'index.json'), 'utf8'));
  if (!Array.isArray(index.apps) || !Array.isArray(index.providers) || !Array.isArray(index.offers)) {
    throw new Error('content feed index is missing required arrays');
  }

  const learningSource = parseLearningIndex(JSON.parse(await readFile(join(contentRoot, 'learning', 'index.json'), 'utf8')));
  const learningArticles = [];
  for (const article of learningSource.articles) {
    const sourceDir = article.contentPath ?? `docs/tutorials/${article.id}`;
    const sources = await Promise.all(['fa', 'en'].map(async lang => {
      const directoryPath = join(projectRoot, sourceDir, `${lang}.md`);
      try { await access(directoryPath); return directoryPath; }
      catch { return join(projectRoot, `${sourceDir}.${lang}.md`); }
    }));
    const [fa, en] = await Promise.all(sources.map(path => readFile(path, 'utf8')));
    const { contentPath: _contentPath, ...publishedArticle } = article;
    learningArticles.push({ ...publishedArticle, body: { fa: fa.trim(), en: en.trim() } });
  }
  for (let order = 0; order < index.apps.length; order++) {
    const id = index.apps[order];
    const app = appManifestSchema.parse(JSON.parse(await readFile(join(contentRoot, 'apps', `${id}.json`), 'utf8')));
    const [fa, en] = await Promise.all(['fa', 'en'].map(lang => readFile(join(projectRoot, 'docs', 'tutorials', id, `${lang}.md`), 'utf8')));
    learningArticles.push({
      id, category: 'applications', kind: 'guide', order: 200 + order,
      title: { fa: app.name, en: app.name }, summary: app.summary,
      sourceUrl: app.docsUrl ?? app.websiteUrl, checkedAt: app.lastVerified,
      appId: id, body: { fa: fa.trim(), en: en.trim() },
    });
  }
  const learningFeed = { ...learningSource, articles: learningArticles };
  assertNoExecutablePayload(JSON.stringify(learningFeed));
  await writeFile(join(feedRoot, 'learning', 'index.json'), JSON.stringify(learningFeed, null, 2) + '\n', 'utf8');

  const news = newsFeedSchema.parse(JSON.parse(await readFile(join(contentRoot, 'news', 'index.json'), 'utf8')));
  if (release) {
    const {tag_name:tag, published_at:published} = release;
    if (release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(tag)) throw Error('Expected stable release');
    const day = new Date(published).toISOString().slice(0,10);
    const id = 'vibehub-' + tag.replaceAll('.', '-');
    const body = {
      fa: 'برای بررسی نسخهٔ نصب‌شده و دریافت به‌روزرسانی، در تنظیمات بخش به‌روزرسانی‌ها را باز کنید.',
      en: 'Open Updates in Settings to check your installed version and get the update.'
    };
    news.news = news.news.filter(item=>item.id!==id);
    news.news.unshift({
      id, title:{fa:'وایب‌هاب ' + tag + ' منتشر شد',en:'VibeHub ' + tag + ' is available'},
      summary:body, body, publishedAt:day, checkedAt:day,
      sourceUrl:'https://github.com/ahmadkhanloo/VibeHub/releases/tag/'+tag
    });
    newsFeedSchema.parse(news);
    await writeFile(join(feedRoot,'news','index.json'),JSON.stringify(news,null,2)+'\n');
  }
  assertNoExecutablePayload(JSON.stringify(news));

  await writeFile(
    join(outputRoot, 'index.html'),
    await readFile(join(projectRoot,'scripts','content-home.html'),'utf8'),
    'utf8'
  );
  await writeFile(join(outputRoot, '.nojekyll'), '', 'utf8');
  return { outputRoot, appCount: index.apps.length, providerCount: index.providers.length, offerCount: index.offers.length, articleCount: learningArticles.length, newsCount: news.news.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const destination = process.argv[2] ? resolve(process.argv[2]) : undefined;
  const release = process.argv[3] ? JSON.parse(await readFile(process.argv[3],'utf8')) : undefined;
  const previous = process.argv[4] ? JSON.parse(await readFile(process.argv[4],'utf8')) : undefined;
  buildContentSite(destination, release, previous)
    .then((result) => {
      process.stdout.write(`Prepared VibeHub content site: ${result.appCount} apps, ${result.providerCount} providers, ${result.offerCount} offers.\n`);
    })
    .catch((error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
}
