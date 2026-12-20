import {previewCoursePack} from './studio-course';
import {test,expect} from '@playwright/test';
import {mockNative} from './mock';
import course from '../../content/learning/course.json';

for(const lang of ['en','zh','fa'] as const)test('offline course update '+lang,async({page})=>{
  if(lang==='fa')await previewCoursePack(page);
  await mockNative(page,'ready',lang);
  const title={en:'New lesson',fa:'درس تازه',zh:'新课程'};
  const body={en:'Offline exercise',fa:'تمرین آفلاین',zh:'离线练习'};
  const pack=structuredClone(course);
  pack.version++;
  pack.tools.find(t=>t.id==='explorer')!.task=body;
  pack.levels[0]!.lessons.push({id:'offline-test',title,body,blocks:[
    {type:'image',text:title,src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='},
    {type:'quiz',text:body,choices:[title,body],answer:1,feedback:title}
  ]} as any);
  let online=true;
  await page.route('**/learning/course.json',route=>online?route.fulfill({json:pack}):route.abort());
  await page.goto('/learning');
  await page.locator('[data-article="offline-test"] a').first().click();
  await expect(page.locator('article img').first()).toBeVisible();
  online=false;
  await page.reload();
  await page.getByRole('button',{name:body[lang],exact:true}).click();
  await expect(page.locator('article [role=status]')).toContainText('✓');
  await page.goto('/learning/files-and-projects');
  await expect(page.locator('[data-topic="files-and-projects"]').getByTestId('tool-practice')).toContainText(body[lang]);
});

test('Studio saves a chapter across reload and previews languages',async({page})=>{
  await mockNative(page,'ready','en');
  await page.route('**/learning/course.json',route=>route.abort());
  await page.goto('/learning?studio=1');
  const toggle=page.getByRole('button',{name:'VibeHub Studio'});
  await toggle.click();
  const editor=page.getByRole('region',{name:'Course editor'});
  const lesson=editor.getByLabel('Lesson',{exact:true});
  await editor.getByText('New chapter',{exact:true}).click();
  const id=await lesson.inputValue();
  expect(id).toMatch(/^lesson-/);
  await editor.getByText('Save snapshot').click();
  await expect(editor.locator('[aria-label=History] option')).toHaveCount(2);
  await page.reload();
  await toggle.click();
  await editor.getByLabel('History').selectOption('0');
  await lesson.selectOption(id);
  await editor.getByLabel('Language',{exact:true}).selectOption('zh');
  await expect(editor.locator('article[lang=zh]')).toBeVisible();
  await expect(editor.getByText('Export course.json')).toBeEnabled();
});

for(const lang of ['en','zh'] as const)test('localized coach and recovery '+lang,async({page})=>{
  await mockNative(page,'ready',lang);
  await page.route('**/learning/course.json',route=>route.abort());
  const previous=structuredClone(course);
  previous.version++;
  const lesson=previous.levels.flatMap(l=>l.lessons).find(l=>l.id==='vibe-intro')!;
  const task=lesson.blocks.find(b=>b.type==='prompt-coach')!.text;
  task[lang]+=lang==='zh'?' 离线恢复。':' Restored offline.';
  await page.addInitScript(pack=>{
    localStorage.setItem('vh.course.1','{');
    localStorage.setItem('vh.course.1.previous',JSON.stringify(pack));
  },previous);
  await page.goto('/learning/vibe-intro');
  const prompt=page.locator('article .coach textarea[readonly]');
  await expect(prompt).toHaveAttribute('lang',lang);
  expect(await prompt.inputValue()).toContain(task[lang]);
  expect(await prompt.inputValue()).not.toMatch(/[آ-ی]/);
});

test('all Chinese course lessons render the shared activities and images',async({page})=>{
  test.setTimeout(120000);
  await mockNative(page,'ready','zh');
  await page.route('**/learning/course.json',route=>route.abort());
  for(const item of course.levels.flatMap(level=>level.lessons)){
    await page.goto('/learning/'+item.id);
    const merged=course.levels.flatMap(l=>l.lessons).some(l=>'includes' in l&&l.includes.includes(item.id));
    const article=merged?page.locator('[data-topic="'+item.id+'"]'):page.locator('article[lang="zh-CN"]');
    if(item.id==='llm-zero'){
      await expect(page).toHaveURL(/agent-model-basics$/);
      await expect(article.locator('.vh-introduction')).toBeVisible();
    }else{
      if(!('workshop' in item)&&!item.id.startsWith('cards-session-')){
        await expect(article).toBeVisible();
        continue;
      }
      const task=item.blocks.find(b=>b.type==='prompt-coach')!.text.zh;
      if(item.id==='vibe-intro')await page.locator('[data-testid="extra-chat"] summary').first().click();
      await expect(article.locator('.coach-flow').first(),item.id).toBeVisible();
      const prompt=article.locator('.coach textarea[readonly]');
      await expect(prompt).toHaveAttribute('lang','zh');
      expect(await prompt.inputValue(),item.id).toContain(task);
      await expect(article.locator('.coach textarea').first(),item.id).toBeVisible();
    }
    await article.locator('img').evaluateAll(images=>Promise.all(images.map(async el=>{
      const image=el as HTMLImageElement;
      image.loading='eager';
      await image.decode();
      if(!image.alt.trim()||!image.naturalWidth)throw Error(image.src);
    })));
  }
});

test('startup caches a new course before Learning opens',async({page})=>{
  await mockNative(page);
  const pack=structuredClone(course);
  pack.version++;
  await page.route('**/learning/course.json',route=>route.fulfill({json:pack}));
  await page.goto('/');
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('vh.course.1')??'{}').version)).toBe(pack.version);
  await expect(page.getByTestId('release-notice')).toHaveCount(0);
});

test('release notice links to signed updates and honors opt-out',async({page})=>{
  await mockNative(page,'new-release');
  await page.goto('/');
  const notice=page.getByTestId('release-notice');
  await expect(notice).toContainText('9.0.0');
  await notice.getByRole('link').click();
  await expect(page).toHaveURL(/settings.*section=updates/);
  const toggle=page.getByRole('switch',{name:'Automatically check for app updates'});
  await toggle.click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await expect(notice).toHaveCount(0);
});
