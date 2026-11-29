import { screen, within } from '@testing-library/angular';

/**
 * The titles of the top-level rows in the "Todos" list, top to bottom; empty when the list is not shown.
 * Rows of Subtodos (in a list nested inside a row) are neither reported nor folded into their parent's text.
 */
export function todoTitles(): string[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  return within(list)
    .queryAllByRole('listitem')
    .filter((row) => row.parentElement?.closest('ul, ol, [role="list"]') === list)
    .map(ownText);
}

/** A row's text without the text of any list nested inside it. */
function ownText(row: HTMLElement): string {
  const copy = row.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('ul, ol, [role="list"]').forEach((nested) => nested.remove());
  return copy.textContent?.trim() ?? '';
}
