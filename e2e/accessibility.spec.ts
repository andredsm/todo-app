import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('has no axe violations in the light and dark themes', async ({ page }) => {
  await page.goto('./');
  const input = page.getByRole('textbox', { name: 'New todo' });
  for (const title of ['Buy milk', 'Pay rent']) {
    await input.fill(title);
    await input.press('Enter');
  }
  // Bring up every kind of control: Subtodos with a progress summary, the open "add subtodo"
  // field, a completed Todo (so Clear completed shows) and an edit field.
  await page.getByRole('button', { name: 'Add subtodo to Buy milk' }).click();
  const subtodoField = page.getByRole('textbox', { name: 'Add a subtodo' });
  for (const title of ['Oat milk', 'Soy milk']) {
    await subtodoField.fill(title);
    await subtodoField.press('Enter');
  }
  await expect(page.getByLabel('0 of 2 subtodos completed')).toHaveText('0/2');
  await page.getByRole('checkbox', { name: 'Toggle Pay rent' }).check();
  await page.getByRole('button', { name: 'Edit Buy milk' }).click();
  await expect(page.getByRole('textbox', { name: 'Edit todo' })).toBeFocused();

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations, `${colorScheme} theme`).toEqual([]);
  }
});
