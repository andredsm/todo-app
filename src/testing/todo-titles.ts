import { screen, within } from '@testing-library/angular';

/**
 * The titles of the top-level rows in the "Todos" list, top to bottom; empty when the list is not shown.
 * Rows of Subtodos (in a list nested inside a row) are neither reported nor folded into their parent's text.
 */
export function todoTitles(): string[] {
  return topLevelRows().map(ownText);
}

/**
 * The titles of the Subtodos shown under the top-level Todo titled `parentTitle`, top to bottom;
 * empty when it shows none. Fails if no such Todo is shown.
 */
export function subtodoTitles(parentTitle: string): string[] {
  const parent = topLevelRows().find((row) => ownText(row) === parentTitle);
  if (!parent) throw new Error(`No top-level Todo titled "${parentTitle}" is shown`);
  const nested = within(parent).queryByRole('list');
  if (!nested) return [];
  return within(nested).queryAllByRole('listitem').map(ownText);
}

function topLevelRows(): HTMLElement[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  return within(list)
    .queryAllByRole('listitem')
    .filter((row) => row.parentElement?.closest(LIST) === list);
}

/**
 * A row's title: its text without the text of any list nested inside it, or of the progress
 * summary, which is an image labelled for assistive tech ("x of y subtodos completed").
 */
function ownText(row: HTMLElement): string {
  const copy = row.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(`${LIST}, [role="img"]`).forEach((nested) => nested.remove());
  return copy.textContent?.trim() ?? '';
}

const LIST = 'ul, ol, [role="list"]';
