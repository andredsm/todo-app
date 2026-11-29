import { screen, within } from '@testing-library/angular';

/** The titles of the rows in the "Todos" list, top to bottom; empty when the list is not shown. */
export function todoTitles(): string[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  return within(list)
    .queryAllByRole('listitem')
    .map((row) => row.textContent?.trim() ?? '');
}
