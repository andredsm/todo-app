import { screen, within } from '@testing-library/angular';

/*
 * Rows are read the way assistive tech announces them: each Todo's title is the accessible name of
 * its "Toggle {title}" checkbox, and a Parent Todo's Subtodos are the list named "Subtodos of {title}".
 * A row being edited shows its edit field instead of the checkbox, so it is not reported.
 */

const TOGGLE = 'Toggle ';

/**
 * The titles of the top-level Todos in the "Todos" list, top to bottom; empty when the list is not
 * shown. Subtodos (in the "Subtodos of …" lists) are not reported.
 */
export function todoTitles(): string[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  const subtodoToggles = new Set(
    within(list)
      .queryAllByRole('list', { name: /^Subtodos of / })
      .flatMap((nested) => toggles(nested)),
  );
  return toggles(list)
    .filter((toggle) => !subtodoToggles.has(toggle))
    .map(titleOf);
}

/**
 * The titles of the Subtodos shown under the top-level Todo titled `parentTitle`, top to bottom;
 * empty when it shows none. Fails if no such Todo is shown.
 */
export function subtodoTitles(parentTitle: string): string[] {
  if (!todoTitles().includes(parentTitle)) {
    throw new Error(`No top-level Todo titled "${parentTitle}" is shown`);
  }
  const nested = screen.queryByRole('list', { name: `Subtodos of ${parentTitle}` });
  return nested ? toggles(nested).map(titleOf) : [];
}

function toggles(container: HTMLElement): HTMLElement[] {
  return within(container).queryAllByRole('checkbox', { name: (name) => name.startsWith(TOGGLE) });
}

function titleOf(toggle: HTMLElement): string {
  return (toggle.getAttribute('aria-label') ?? '').slice(TOGGLE.length);
}
