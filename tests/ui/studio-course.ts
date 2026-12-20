import type {Page} from '@playwright/test';

// Exercise the existing three-language course.json editor and renderer.
// Persian book acceptance uses the default reader in reader-book and course-labs.
export async function previewCoursePack(page:Page){
  await page.addInitScript(()=>sessionStorage.setItem('vh.studio.source','course.json'));
}
