import { expect, test, type Page } from '@playwright/test';

async function addTodos(page: Page, ...titles: string[]) {
  const input = page.getByRole('textbox', { name: 'New todo' });
  for (const title of titles) {
    await input.fill(title);
    await input.press('Enter');
  }
}

const todoTitles = (page: Page) => page.getByRole('list', { name: 'Todos' }).getByRole('listitem');

const filterLink = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Filters' }).getByRole('link', { name });

test('adds a Todo typed into the focused input', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Todos' })).toBeVisible();

  const input = page.getByRole('textbox', { name: 'New todo' });
  await expect(input).toBeFocused();
  await input.fill('Buy milk');
  await input.press('Enter');

  await expect(todoTitles(page)).toHaveText(['Buy milk']);
  await expect(input).toHaveValue('');
});

test('completing a Todo updates the items-left count', async ({ page }) => {
  await page.goto('./');
  await addTodos(page, 'Buy milk', 'Pay rent');

  const count = page.getByRole('status');
  await expect(count).toHaveText('2 items left');

  await page.getByRole('checkbox', { name: 'Toggle Buy milk' }).check();

  await expect(count).toHaveText('1 item left');
});

test('switching Filters changes the list and follows back and forward', async ({ page }) => {
  await page.goto('./');
  await addTodos(page, 'Buy milk', 'Pay rent');
  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).check();

  await filterLink(page, 'Active').click();
  await expect(page).toHaveURL(/#\/active$/);
  await expect(todoTitles(page)).toHaveText(['Buy milk']);
  await expect(filterLink(page, 'Active')).toHaveAttribute('aria-current', 'page');

  await filterLink(page, 'Completed').click();
  await expect(page).toHaveURL(/#\/completed$/);
  await expect(todoTitles(page)).toHaveText(['Pay rent']);

  await page.goBack();
  await expect(page).toHaveURL(/#\/active$/);
  await expect(todoTitles(page)).toHaveText(['Buy milk']);

  await page.goForward();
  await expect(todoTitles(page)).toHaveText(['Pay rent']);

  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).uncheck();
  await expect(page.getByText('No completed todos.')).toBeVisible();

  await filterLink(page, 'All').click();
  await expect(todoTitles(page)).toHaveText(['Buy milk', 'Pay rent']);
});

test('Todos, their completed state and the Filter survive a reload', async ({ page }) => {
  await page.goto('./');
  await addTodos(page, 'Buy milk', 'Pay rent');
  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).check();
  await filterLink(page, 'Completed').click();
  await expect(todoTitles(page)).toHaveText(['Pay rent']);

  await page.reload();

  await expect(page).toHaveURL(/#\/completed$/);
  await expect(todoTitles(page)).toHaveText(['Pay rent']);
  await expect(page.getByRole('checkbox', { name: 'Toggle Pay rent' })).toBeChecked();
  await expect(page.getByRole('status')).toHaveText('1 item left');

  await filterLink(page, 'All').click();
  await expect(todoTitles(page)).toHaveText(['Buy milk', 'Pay rent']);
});
