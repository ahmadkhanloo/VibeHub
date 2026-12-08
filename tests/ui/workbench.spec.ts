import { test, expect } from '@playwright/test';
import { mockNative } from './mock';

test('the sidebar links directly to each destination and legacy routes remain usable', async ({ page }) => {
  await mockNative(page);
  await page.goto('/');
  const sidebar = page.getByRole('navigation', { name: 'Main navigation' });
  for (const [label, route] of [['Accounts','/accounts'],['API notebook','/connections/api'],['Proxy','/connections/proxy'],['Learning path','/learning'],['Tool guides','/learning?view=reference'],['News','/learning?view=news']]) {
    await expect(sidebar.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', route);
  }
  await expect(sidebar.getByRole('link', { name: 'Diagnostics', exact: true })).toHaveCount(0);
  // The terminal opens from the top bar.
  await expect(sidebar.getByRole('link', { name: 'Terminal', exact: true })).toHaveCount(0);
  await expect(sidebar.getByRole('link', { name: /More tools/i })).toHaveCount(0);
  for (const [legacy, destination] of [['/connections','/connections/api'],['/proxy','/connections/proxy'],['/settings?panel=terminal','/']]) {
    await page.goto(legacy);
    await expect.poll(() => new URL(page.url()).pathname).toBe(destination);
  }
});

test('restored theme family and accent survive reload', async ({ page }) => {
  await mockNative(page);
  await page.goto('/settings');
  await expect(page.locator('.vh-theme-preview')).toHaveCount(8);
  await page.locator('button[data-theme="nord"][data-mode="dark"]').click();
  await page.getByRole('button', { name: 'Emerald', exact: true }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nord');
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'emerald');
});

test('optional setup can be reopened and exited without blocking the workspace', async ({ page }) => {
  await mockNative(page);
  await page.goto('/onboarding');
  await expect(page.getByRole('heading', { name: 'Make VibeHub yours' })).toBeVisible();
  await page.getByRole('button', { name: 'Set up later', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Apps', exact: true })).toBeVisible();
});
