import {previewCoursePack} from './studio-course';
import {expect, test} from '@playwright/test';
import course from '../../content/learning/course.json';
import {mockNative} from './mock';

for (const language of ['fa', 'en', 'zh'] as const) {
  test(`Each lesson offers a paced chat and agent prompt in ${language}`, async ({page}) => {
    test.setTimeout(240_000);
    if(language==='fa')await previewCoursePack(page);
    await mockNative(page, 'ready', language);
    await page.route('https://**/*', route => route.abort());
    const m = course.messages;
    const lessons = course.levels.flatMap(level => level.lessons);
    for (const lesson of lessons) {
      await page.goto('/learning/' + lesson.id);
      await expect(page.locator('article').first()).toBeVisible();
      const merged=lessons.some(l=>'includes' in l&&l.includes.includes(lesson.id));
      const scope=merged?page.locator('[data-topic="'+lesson.id+'"]'):page.locator('article').first();
      const prompt = scope.locator('.coach textarea');
      if('practice' in lesson){
        const steps=scope.getByTestId('agent-steps');
        await expect(steps).toHaveCount(1);
        for(const step of lesson.practice.steps)await expect(steps).toContainText(step[language]);
        await expect(steps).toContainText(lesson.practice.check[language]);
      }
      if (lesson.id === 'llm-zero') {
        await expect(page).toHaveURL(/agent-model-basics$/);
        continue;
      }
      if(lesson.id==='vibe-intro')await page.locator('[data-testid="extra-chat"] summary').first().click();
      const task = lesson.blocks.find(b => b.type === 'prompt-coach')!;
      expect(task, lesson.id).toBeDefined();
      const controls = scope.locator('.coach fieldset').filter({has: page.locator('textarea')});
      for (const [label, mode, other] of [
        [m.Coach_110, m.Coach_103, m.Coach_102],
        [m.Coach_111, m.Coach_102, m.Coach_103],
      ] as const) {
        await controls.getByRole('button', {name: label[language], exact:true}).click();
        const value = await prompt.inputValue();
        for (const part of [task.text, m.Coach_100, m.Coach_101, mode, m.Coach_104, m.Coach_105, m.Coach_106]) {
          expect(value, lesson.id).toContain(part[language]);
        }
        expect(value).not.toContain(other[language]);
        if (lesson.id === 'git-first-commit') expect(value).toContain('git log -1 --stat');
        if (lesson.id === 'git-agent-github') expect(value).toContain('feature/remove-item');
      }
      if (lesson.id === 'desktop-agent-basics') {
        await expect(page.locator('article').first()).toContainText('AGENTS.md');
        const question = lesson.blocks.find(b => b.type === 'scenario')!;
        if (!('choices' in question)) throw Error('Missing decision log exercise');
        const quiz = page.locator('section').filter({hasText: question.text[language]}).last();
        for (const index of [0,1,2]) {
          await quiz.getByRole('button', {name: question.choices[index]![language], exact:true}).click();
          await expect(quiz.getByRole('status')).toContainText(index === 2 ? '✓' : '✗');
        }
      }
    }
  });
}
