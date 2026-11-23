import { expect, test } from '@playwright/test';

test('switching Filters changes the list and survives back, forward and reload', async ({
  page,
}) => {
  await page.goto('/');

  const input = page.getByRole('textbox', { name: 'New todo' });
  await input.fill('Buy milk');
  await input.press('Enter');
  await input.fill('Pay rent');
  await input.press('Enter');
  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).check();

  const list = page.getByRole('list', { name: 'Todos' }).getByRole('listitem');
  const filters = page.getByRole('navigation', { name: 'Filters' });

  await filters.getByRole('link', { name: 'Active' }).click();
  await expect(page).toHaveURL(/#\/active$/);
  await expect(list).toHaveText(['Buy milk']);
  await expect(filters.getByRole('link', { name: 'Active' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await filters.getByRole('link', { name: 'Completed' }).click();
  await expect(page).toHaveURL(/#\/completed$/);
  await expect(list).toHaveText(['Pay rent']);

  await page.goBack();
  await expect(page).toHaveURL(/#\/active$/);
  await expect(list).toHaveText(['Buy milk']);

  await page.goForward();
  await expect(list).toHaveText(['Pay rent']);

  await page.reload();
  await expect(list).toHaveText(['Pay rent']);

  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).uncheck();
  await expect(page.getByText('No completed todos.')).toBeVisible();

  await filters.getByRole('link', { name: 'All' }).click();
  await expect(list).toHaveText(['Buy milk', 'Pay rent']);
});
