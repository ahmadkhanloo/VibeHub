import { test, expect } from '@playwright/test';
import { mockNative } from './mock';
import index from '../../content/learning/book/index.json';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

test.beforeEach(async ({page})=>{
  await mockNative(page,'ready','fa');
});
test('Persian path and migrated progress',async ({page})=>{
  await page.addInitScript(()=>{if(!localStorage.getItem('vh.reader.legacy'))
    localStorage.setItem('vibehub.progress.v1',JSON.stringify({'files-and-projects':true}))});
  await page.goto('/learning');
  const row=(id:string)=>page.locator('[data-article="'+id+'"]');
  await expect(row('desktop-agent-basics').locator('.vh-book-update')).toBeVisible();
  await row('agent-model-basics').getByTestId('lesson-done-toggle').click();
  await expect(row('model-cost-context').getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','false');
  await page.goto('/learning/files-and-projects');
  await expect(page.locator('.book-reader')).toBeVisible();
  await expect(page.locator('.book-reader')).not.toContainText('شروع با VibeHub');
});

// Check reader compatibility with older packs without putting exercises back into lessons.
async function previousComponents(page:import('@playwright/test').Page){
  const files:Record<string,string>={
    'fa/legacy.md':'# خوانشگر قدیمی\nاجزای تعاملی\n\n::flow|budget.json\n::survey|دریافت پرسش‌نامه',
    'fa/budget.json':readFileSync('tests/ui/budget.json','utf8').replace(/\r\n/g,'\n')
  };
  const hashes=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
  const fixture={...index,version:index.version+1,credit:{},aliases:{},revisions:{},
    locales:{fa:{updated:'جدید',chapters:[{title:'سازگاری',ids:['legacy']}]}}};
  await page.route('https://ahmadkhanloo.github.io/VibeHub/feed/learning/book/**',r=>{
    const key=r.request().url().split('/book/')[1]!;
    return key==='manifest.json'?r.fulfill({json:{index:fixture,hashes}}):r.fulfill({body:files[key]});
  });
  await page.goto('/learning');
  await page.locator('[data-article="legacy"] a').click();
}
test('legacy flow renderer supports all six edges',async({page})=>{
  await previousComponents(page);
  const flow=page.locator('.book-flow');
  const inputs=flow.locator('select');
  for(const [i,value] of [1,4,2,3,5,6].entries())await inputs.nth(i).selectOption(String(value));
  for(const value of ['0','1','2','3']){
    await inputs.last().selectOption(value);
    await flow.locator('button').first().click();
    await expect(flow.locator('output strong')).toBeVisible();
  }
});
test('all Persian articles render with local figures',async({page})=>{
  test.setTimeout(210000);
  for(const id of index.locales.fa.chapters.flatMap(c=>c.ids)){
    await page.goto('/learning/'+id);
    const body=page.locator('.book-reader');
    await expect(body,id).toBeVisible();
    if(!id.startsWith('cards-')){
      await expect(body.locator('figure img')).toHaveCount(1);
      await expect(body.locator('button,select,input,textarea,.vh-lesson-prompt,.book-flow')).toHaveCount(0);
      await expect(body.locator('h2')).toHaveCount(2);
    }
    const count=(readFileSync('content/learning/book/fa/'+id+'.md','utf8').match(/^(!\[|::figure|::image)/gm)??[]).length;
    await expect(body.locator('img:visible'),id).toHaveCount(count);
    for(const img of await body.locator('img:visible').all()){
      await img.scrollIntoViewIfNeeded();
      await expect.poll(()=>img.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);
    }
  }
});
test('only changed files download and survive offline reload',async({page})=>{
  const dir='content/learning/book/fa';
  const file='fa/vibe-intro.md';
  const hashes:Record<string,string>={};
  const marker='نسخهٔ آزمایشی';
  let article='';
  for(const name of readdirSync(dir)){
    let source=readFileSync(dir+'/'+name,'utf8').replace(/\r\n/g,'\n');
    if('fa/'+name===file)article=source+='\n\n'+marker;
    hashes['fa/'+name]=createHash('sha256').update(source).digest('hex');
  }
  const requests:string[]=[];
  await page.route('https://ahmadkhanloo.github.io/VibeHub/feed/learning/book/**',r=>{
    const path=r.request().url().split('/book/')[1]!;
    if(path==='manifest.json')return r.fulfill({json:{index:{...index,version:index.version+1},hashes}});
    requests.push(path);
    return path===file?r.fulfill({body:article}):r.abort();
  });
  await page.goto('/learning/vibe-intro');
  await expect(page.locator('.book-reader')).toContainText(marker);
  expect(requests).toEqual([file]);
  const broken={...hashes,[file]:'0'.repeat(64)};
  await page.route('https://ahmadkhanloo.github.io/VibeHub/feed/learning/book/**',r=>
    r.request().url().endsWith('manifest.json')
      ? r.fulfill({json:{index:{...index,version:index.version+2},hashes:broken}})
      : r.fulfill({body:'corrupt'}));
  const invalid=page.waitForResponse(r=>r.url().endsWith('/book/'+file));
  await page.reload();
  await invalid;
  await expect(page.locator('.book-reader')).toContainText(marker);
  await page.route('https://ahmadkhanloo.github.io/VibeHub/feed/learning/book/**',r=>r.abort());
  await page.reload();
  await expect(page.locator('.book-reader')).toContainText(marker);
});

test('questionnaire download reproduces the worked debugging and scoring example',async({page,context})=>{
  await previousComponents(page);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:/دریافت پرسش/}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe('survey.html');
  const source=readFileSync(await file.path(),'utf8');
  const sample=await context.newPage();
  async function submit(html:string){
    await sample.goto('about:blank');
    await sample.setContent(html);
    for(const [i,val] of ['5','1','4'].entries())await sample.locator('select').nth(i).selectOption(val);
    await sample.locator('button').click();
  }
  const error=sample.waitForEvent('pageerror');
  await submit(source);
  expect((await error).message).toContain('null');
  const repaired=source.replace('<output ','<output id="result" ');
  await submit(repaired);
  await expect(sample.locator('output')).toContainText('10');
  await submit(repaired.replace('total=a+b+c','total=a+(6-b)+c'));
  await expect(sample.locator('output')).toContainText('14');
  const csv=sample.waitForEvent('download');
  await sample.locator('a').click();
  expect(readFileSync(await (await csv).path(),'utf8')).toContain('P01,5,1,4,14');
});

test('Git category shows both Persian chapters and uses the new reader',async({page})=>{
  await page.goto('/learning?category=git');
  const rows=page.getByTestId('learning-row');
  await expect(rows).toHaveCount(2);
  for(const id of ['git-first-commit','git-agent-github']){
    await page.locator('[data-article="'+id+'"] a').click();
    await expect(page.locator('.book-reader')).toBeVisible();
    await page.goBack();
  }
});
