import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('has no axe violations in the light and dark themes', async ({ page }) => {
  await page.goto('./');
  const input = page.getByRole('textbox', { name: 'New todo' });
  for (const title of ['Buy milk', 'Pay rent']) {
    await input.fill(title);
    await input.press('Enter');
  }
  // Bring up every kind of control: a completed Todo (so Clear completed shows) and an edit field.
  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).check();
  await page.getByRole('button', { name: 'Edit Buy milk' }).click();
  await expect(page.getByRole('textbox', { name: 'Edit todo' })).toBeFocused();

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations, `${colorScheme} theme`).toEqual([]);
  }
});
