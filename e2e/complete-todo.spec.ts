import { expect, test } from '@playwright/test';

test('completing a Todo updates the items-left count', async ({ page }) => {
  await page.goto('/');

  const input = page.getByRole('textbox', { name: 'New todo' });
  await input.fill('Buy milk');
  await input.press('Enter');
  await input.fill('Pay rent');
  await input.press('Enter');

  const count = page.getByRole('status');
  await expect(count).toHaveText('2 items left');

  await page.getByRole('checkbox', { name: 'Toggle Buy milk' }).check();

  await expect(count).toHaveText('1 item left');

  await page.reload();

  await expect(page.getByRole('checkbox', { name: 'Toggle Buy milk' })).toBeChecked();
  await expect(count).toHaveText('1 item left');
});
