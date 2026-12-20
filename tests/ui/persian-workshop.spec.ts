import course from '../../content/learning/course.json';
const lessons=course.levels.flatMap(level=>level.lessons);
import {test,expect} from '@playwright/test';
import {mockNative} from './mock';

test('Persian workshop interleaves six sessions and computes counts offline',async({page})=>{
  await mockNative(page,'ready','fa');
  await page.goto('/learning');
  const rows=page.locator('.vh-learning-group ol [data-article]');
  await expect(rows).toHaveCount(lessons.length);
  const ids=await rows.evaluateAll(xs=>xs.map(el=>el.getAttribute('data-article')));
  expect(ids).toEqual(lessons.map(l=>l.id));
  await page.goto('/learning/cards-session-1');
  await page.locator('textarea:not([readonly])').first().fill('آزمون');
  await page.getByTestId('lesson-done-toggle').click();
  await page.reload();
  await expect(page.locator('textarea:not([readonly])').first()).toHaveValue('آزمون');
  await expect(page.getByTestId('lesson-done-toggle')).toHaveAttribute('aria-pressed','true');
  await page.goto('/learning/cards-session-2');
  const task=page.frameLocator('article iframe');
  await task.locator('#go').click();
  await task.locator('.blue').click();
  await expect(task.locator('.green')).toBeDisabled();
  await task.locator('#reset').click();
  await expect(task.locator('#go')).toBeEnabled();
  await page.goto('/learning/cards-session-5');
  const lab=page.locator('.datalab');
  await expect(lab.locator('[data-count]').first()).toHaveAttribute('data-count','3/4');
  await lab.getByRole('button',{name:'نمونهٔ ۱۲۰ دور'}).click();
  expect(await lab.locator('[data-count]').evaluateAll(xs=>xs.slice(2).map(el=>el.getAttribute('data-count')))).toEqual(['30/57','48/76','34/56','19/37','18/29','17/47','13/19','12/18']);
});

test('introduction, offline atlas, two chat paths and legacy progress',async({page})=>{
  await mockNative(page,'ready','fa');
  await page.goto('/learning');
  const progress=page.locator('.vh-learning-progress progress');
  await expect(progress).toHaveAttribute('max',String(lessons.length));
  const ids=await page.locator('.vh-learning-group ol [data-article]').evaluateAll(xs=>xs.map(el=>el.getAttribute('data-article')!));
  expect(ids[0]).toBe('llm-zero');
  await page.goto('/learning/llm-zero');
  await expect(page.locator('.vh-company-list img')).toHaveCount(10);
  await expect(page.locator('.vh-intro-guide dt')).toHaveCount(10);
  await expect(page.locator('.vh-intro-guide')).toContainText('Sonnet');
  await expect(page.locator('.vh-intro-guide')).toContainText('DeepSeek V4.1 Flash');
  await expect(page.locator('.vh-introduction')).toContainText('OpenAI');
  await expect(page.locator('article input, article textarea, article [role="radio"]')).toHaveCount(0);
  await page.getByText('رد کردن مقدمه').click();
  await page.goto('/learning');
  await expect(progress).toHaveAttribute('max',String(lessons.length-1));
  await expect(page.locator('[data-article="llm-zero"]')).toContainText('رد شده');
  await page.context().setOffline(true);
  await page.getByText('راهنمای آفلاین مدل‌های هوش مصنوعی').click();
  await expect(page.locator('.ai-course tbody tr')).toHaveCount(course.models.length);
  await page.context().setOffline(false);
  await page.goto('/learning/vibe-intro');
  for(const name of ['DeepSeek Chat','Z.ai']){
    await page.getByRole('button',{name,exact:true}).click();
    await page.locator('.ai-course figure img').evaluate(el=>(el as HTMLImageElement).decode());
  }
  await page.evaluate(ids=>localStorage.setItem('vibehub.progress.v1',JSON.stringify(Object.fromEntries(ids.map(id=>[id,true])))),ids.slice(1));
  await page.goto('/learning');
  await expect(progress).toHaveAttribute('value',String(lessons.length-1));
  await expect(progress).toHaveAttribute('max',String(lessons.length-1));
  await page.goto('/learning/llm-zero');
  await page.getByTestId('lesson-done-toggle').click();
  await page.goto('/learning');
  await expect(progress).toHaveAttribute('value',String(lessons.length));
  await expect(progress).toHaveAttribute('max',String(lessons.length));
});

test('Persian coaching covers the existing path and keeps lesson zero conceptual',async({page,context})=>{
  test.setTimeout(180000);
  await mockNative(page,'ready','fa');
  await context.grantPermissions(['clipboard-write','clipboard-read']);
  await page.goto('/learning');
  const rows=page.locator('.vh-learning-group ol [data-article]');
  await expect(rows).toHaveCount(lessons.length);
  const ids=await rows.evaluateAll(xs=>xs.map(el=>el.getAttribute('data-article')!));
  const coach=page.locator('.coach');
  for(const id of ids){
    if(id!=='llm-zero'&&!lessons.some(l=>l.id===id && ('workshop' in l||id.startsWith('cards-session-'))))continue;
    await page.goto('/learning/'+id);
    await expect(page.locator('article')).toBeVisible();
    if(id==='llm-zero'){
      await expect(coach).toHaveCount(0);
      continue;
    }
    await expect(coach.locator('.coach-flow li').first(),id).toBeVisible();
    await expect(coach.locator('textarea'),id).toHaveValue(/هر بار فقط یک قدم پیش برو/);
  }
  await coach.getByText('ایجنت OpenCode',{exact:true}).click();
  await expect(coach.locator('textarea')).toHaveValue(/در OpenCode هستیم/);
  await coach.locator('input[type=text]').fill('فایل نمونه پیدا نشد');
  await expect(coach.locator('textarea')).toHaveValue(/فایل نمونه پیدا نشد/);
  await coach.getByText('کپی پرامپت تمرین').click();
  await expect(coach.getByText('پرامپت کپی شد.')).toBeVisible();
  expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g, "\n")).toBe(await coach.locator('textarea').inputValue());
  await coach.getByText('چت DeepSeek یا Z.ai').click();
  await expect(coach.locator('textarea')).toHaveValue(/در چت هستیم/);
});

test('five guided simulations provide observable feedback',async({page})=>{
  await mockNative(page,'ready','fa');
  const coach=page.locator('.coach');
  await page.goto('/learning/agent-model-basics');
  await coach.getByText('انجام در محدودهٔ مجاز').first().click();
  await expect(coach).toContainText('درست است');
  await page.goto('/learning/cards-session-1');
  await expect(coach.locator('section fieldset')).toHaveCount(3);
  for(const field of await coach.locator('section fieldset').all()) await field.locator('button').last().click();
  await expect(coach).toContainText('قابل آزمون است');
  await page.goto('/learning/testing-basics');
  await coach.getByRole('button',{name:'منطق',exact:true}).click();
  await expect(coach).toContainText('درست است');
  await page.goto('/learning/python-project-layout');
  await coach.locator('select').selectOption('1');
  await coach.getByText('ذخیرهٔ امتیاز',{exact:true}).click();
  await coach.getByText('گام بعد',{exact:true}).click();
  await expect(coach).toContainText('سرویس آن را دریافت نکرد');
  await page.goto('/learning/release-basics');
  await expect(coach).toContainText('1.80');
  await coach.locator('input[type=range]').last().fill('12');
  await expect(coach).toContainText('زمان بیشتری لازم شد');
});

test('model families and reasoning simulator stay independent of the selected chat',async({page})=>{
  await mockNative(page,'ready','fa');
  await page.goto('/learning/agent-model-basics');
  const families=page.getByRole('region',{name:'خانواده‌های مدل'});
  await expect(families.locator('dt')).toHaveCount(8);
  await expect(families).toContainText('Fable');
  await expect(families).toContainText('Astra');
  const lab=page.getByRole('region',{name:'شبیه‌ساز انتخاب مدل'});
  const check=lab.getByRole('button',{name:'بررسی انتخاب من'});
  await expect(check).toBeDisabled();
  for(const label of ['سبک','Max','چت برای تحلیل','متن دستور و خروجی نمونه'])
    await lab.getByRole('button',{name:label,exact:true}).click();
  await check.click();
  await expect(lab.getByRole('status')).toContainText('سهمیهٔ بیشتری');
  await lab.getByRole('button',{name:'Instant'}).click();
  await check.click();
  await expect(lab.getByRole('status')).toContainText('سطح تفکر مناسب است');
  await lab.getByRole('button',{name:'مسئلهٔ 3'}).click();
  await expect(check).toBeDisabled();
  await expect(page.locator('.coach textarea')).toHaveValue(/سطح تفکر/);
  await page.goto('/learning/model-atlas?view=reference');
  await expect(families.locator('dt')).toHaveCount(8);
  await expect(families).toContainText('پنج‌ساعته');
});
