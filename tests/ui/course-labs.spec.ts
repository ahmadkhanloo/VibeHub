import {test, expect} from '@playwright/test';
import {mockNative} from './mock';
import book from '../../content/learning/book/index.json';
import course from '../../content/learning/course.json';

for(const lang of ['fa','en','zh'] as const)test('interactive labs '+lang,async({page})=>{
  await mockNative(page,'ready',lang);
  await page.goto('/learning/runtime-lab');
  if(lang==='fa'){
    await expect(page.locator('.book-reader .vh-lesson-prompt').first()).toBeVisible();
    await page.getByTestId('lesson-done-toggle').click();
    await page.goto('/learning/storage-lab');
    await expect(page.locator('.book-reader')).toContainText('CSV');
    await page.goto('/learning/runtime-lab');
    await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','true');
    return;
  }
  const runtime=page.getByTestId('runtime-lab');
  await expect(page.locator('table').filter({hasText:'npm'}).first()).toBeVisible();
  const files=runtime.locator('fieldset');
  await files.first().getByRole('button').nth(1).click();
  await expect(files.first()).toContainText(course.messages.Lab_8[lang]);
  for(let i=0;i<3;i++){
    await files.nth(i).getByRole('button').nth(i).click();
    await expect(files.nth(i).getByRole('status')).toContainText('✓');
  }
  await expect(page.locator('.coach textarea')).toBeVisible();
  await page.getByTestId('lesson-done-toggle').click();
  await page.goto('/learning/storage-lab');
  const storage=page.getByTestId('storage-lab');
  const buttons=storage.getByRole('button');
  for(const mode of [0,1]){
    if(mode)await buttons.nth(1).click();
    await buttons.nth(2).click();
    await buttons.nth(3).click();
    await expect(storage.locator('a')).toHaveAttribute('href',/1%2CL%0D%0A2%2CR/);
    await buttons.nth(4).click();
    await expect(storage.locator('tbody tr')).toHaveCount(mode*2);
  }
  await page.goto('/learning/runtime-lab');
  await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','true');
});

test('Studio previews a translated tool edit and checks translation coverage',async({page})=>{
  await mockNative(page,'ready','en');
  await page.route('**/learning/course.json',route=>route.abort());
  await page.goto('/learning?studio=1');
  await page.getByRole('button',{name:'VibeHub Studio'}).click();
  const editor=page.getByRole('region',{name:'Course editor'});
  await editor.getByLabel('Lesson',{exact:true}).selectOption('files-and-projects');
  await editor.getByText('Lesson tools',{exact:true}).click();
  const fields=editor.locator('fieldset').filter({has:page.locator('legend',{hasText:/^task$/})}).last();
  await fields.locator('textarea').first().fill('پوشهٔ آزمایشی را باز کن.');
  await expect(editor.getByText('Export course.json')).toBeDisabled();
  await fields.locator('textarea').nth(1).fill('Open the demo folder.');
  await fields.locator('textarea').nth(2).fill('打开演示文件夹。');
  await expect(editor.getByText('Export course.json')).toBeEnabled();
  await editor.getByLabel('Language',{exact:true}).selectOption('zh');
  await expect(editor.getByTestId('tool-practice')).toContainText('打开演示文件夹。');
});

for(const lang of ['fa','en','zh'] as const)test('integrated learning tracks '+lang,async({page,context})=>{
  await mockNative(page,'ready',lang);
  await page.route('**/learning/course.json',route=>route.abort());
  await page.goto('/learning');
  const tabs=page.getByTestId('course-tabs').getByRole('button');
  const total=lang==='fa'?25:21;
  const next=lang==='fa'?'prompt-basics':'design-basics';
  const rows=page.getByTestId('learning-row');
  await expect(tabs).toHaveCount(2);
  await expect(page.getByText('VibeHub Studio')).toHaveCount(0);
  await expect(page.locator('[data-project="modeling"]')).toHaveCount(6);
  for(const pair of await page.locator('li:has([data-project="cards"])').all()){
    const badges=pair.locator('.vh-learning-step-number');
    const numbers=await badges.allTextContents();
    expect(numbers[0]).toEqual(numbers[1]);
    expect(await badges.evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n).backgroundColor)).size)).toBe(2);
  }
  await expect(rows).toHaveCount(total);
  await expect(page.locator('.vh-learning-group')).toHaveCount(6);
  await expect(page.locator('.vh-learning-supplementary')).toHaveCount(0);
  for(const [index,chapter] of course.levels.entries()){
    const last=page.locator('.vh-learning-group').nth(index).getByTestId('learning-row').last();
    await expect(last).toHaveAttribute('data-article',lang==='fa'?book.locales.fa.chapters[index]!.ids.at(-1)!:chapter.lessons.at(-1)!.id);
  }
  await page.locator('[data-article="cards-session-1"] a').click();
  await expect(page.locator('.vh-learning-step-link[href="/learning/'+next+'"]')).toBeVisible();
  await page.goto('/learning');
  await tabs.first().click();
  await expect(rows).toHaveCount(total);
  await expect(page.locator('[data-project="modeling"]')).toHaveCount(0);
  await page.locator('[data-article="cards-session-1"] a').click();
  await expect(page.locator('.vh-learning-step-link[href="/learning/'+next+'?track=cards"]')).toBeVisible();
  await page.getByTestId('lesson-done-toggle').click();
  await page.locator('a[href="/learning?track=cards"]').first().click();
  await expect(page.locator('progress')).toHaveAttribute('value','1');
  await tabs.last().click();
  await expect(page.getByText(course.messages.Path_3[lang],{exact:true})).toHaveCount(6);
  await expect(rows).toHaveCount(total-6);
  await expect(page.locator('[data-project="cards"]')).toHaveCount(0);
  await expect(page.locator('progress')).toHaveAttribute('max',String(total-6));
  await page.locator('[data-article="'+(lang==='fa'?'desktop-agent-basics':'first-project')+'"] a').click();
  await expect(page.locator('.vh-learning-step-link[href="/learning/'+next+'?track=modeling"]')).toBeVisible();
  await page.locator('a[href="/learning?track=modeling"]').first().click();
  await tabs.last().click();
  await expect(rows).toHaveCount(total);
  await expect(page.locator('progress')).toHaveAttribute('value','1');
  await page.locator('[data-article="git-first-commit"] a').click();
  if(lang==='fa'){
    const prompts=page.locator('.book-reader .vh-lesson-prompt');
    await expect(prompts).toHaveCount(3);
    await context.grantPermissions(['clipboard-write','clipboard-read']);
    await prompts.first().getByRole('button').click();
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain((await prompts.first().locator('div').first().innerText()).trim());
    await page.goto('/learning/cli-basics');
    await expect(page.locator('.book-reader')).toBeVisible();
    await expect(page.getByTestId('lesson-done-toggle')).toHaveCount(1);
    return;
  }
  const exercise=page.getByTestId('agent-steps');
  await expect(exercise.getByRole('button')).toHaveCount(3);
  await context.grantPermissions(['clipboard-write','clipboard-read']);
  await exercise.getByRole('button').first().click();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('git-practice');
  await page.goto('/learning/cli-basics');
  await expect(page.locator('[data-topic="cli-basics"]')).toHaveAttribute('open','');
  await expect(page.getByTestId('lesson-done-toggle')).toHaveCount(1);
  await expect(page.getByTestId('agent-steps')).toHaveCount(1);
});

test('every former supplementary link opens inside the owning lesson',async({page})=>{
  test.setTimeout(120000);
  await mockNative(page,'ready','fa');
  await page.route('**/learning/course.json',route=>route.abort());
  const lessons=course.levels.flatMap(level=>level.lessons);
  const old=lessons.flatMap(l=>'includes' in l?l.includes:[]).filter(key=>!lessons.some(l=>l.id===key));
  expect(old).toHaveLength(11);
  for(const key of old){
    await page.goto('/learning/'+key);
    const target=book.aliases[key as keyof typeof book.aliases]??key;
    await expect(page.locator('.book-reader .guide').first(),key).toBeVisible();
    await expect(page.locator('.vh-course-lesson-link[aria-current="page"]')).toHaveAttribute('href','/learning/'+target);
    await expect(page.getByTestId('lesson-done-toggle'),key).toHaveCount(1);
  }
});
