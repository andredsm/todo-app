import { expect, test } from '@playwright/test';

test('loads the app and shows the "Todos" heading', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Todos' })).toBeVisible();
});
