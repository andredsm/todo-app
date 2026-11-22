import { expect, test } from '@playwright/test';

test('a Todo added by the user survives a reload', async ({ page }) => {
  await page.goto('/');

  const input = page.getByRole('textbox', { name: 'New todo' });
  await expect(input).toBeFocused();
  await input.fill('Buy milk');
  await input.press('Enter');

  const todos = page.getByRole('list', { name: 'Todos' }).getByRole('listitem');
  await expect(todos).toHaveText(['Buy milk']);

  await page.reload();

  await expect(todos).toHaveText(['Buy milk']);
});
