import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Labelling', () => {
  it('gives every control an accessible name', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    expect(screen.getByRole('textbox', { name: 'New todo' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Mark all as completed' })).toBeInTheDocument();
    for (const title of ['Buy milk', 'Pay rent']) {
      expect(screen.getByRole('checkbox', { name: `Toggle ${title}` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: `Edit ${title}` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: `Delete ${title}` })).toBeInTheDocument();
    }
    const filters = screen.getByRole('navigation', { name: 'Filters' });
    for (const name of ['All', 'Active', 'Completed']) {
      expect(within(filters).getByRole('link', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Clear completed' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit Buy milk' }));

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk');
  });

  it('announces the items-left count in a polite live region', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
    });

    const count = screen.getByRole('status');
    expect(count).toHaveTextContent('1 item left');
    expect(count).toHaveAttribute('aria-live', 'polite');
  });
});

describe('Keyboard walkthrough', () => {
  it('adds, toggles, edits, deletes, marks all, clears completed and filters without a mouse', async () => {
    const { fixture } = await renderApp();
    const user = userEvent.setup();

    // Add: the new-Todo input has focus on load.
    expect(screen.getByRole('textbox', { name: 'New todo' })).toHaveFocus();
    await user.keyboard('Buy milk{Enter}Pay rent{Enter}Walk dog{Enter}');
    expect(todoTitles()).toEqual(['Buy milk', 'Pay rent', 'Walk dog']);

    // Toggle: Tab past mark-all to the first row's checkbox and press Space.
    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'Mark all as completed' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'Toggle Buy milk' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Toggle Buy milk' })).toBeChecked();

    // Edit: Tab past "add subtodo" to the Edit button, press Enter, type, save with Enter.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Add subtodo to Buy milk' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Edit Buy milk' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    await user.keyboard('{Control>}a{/Control}Buy oat milk{Enter}');
    expect(todoTitles()).toEqual(['Buy oat milk', 'Pay rent', 'Walk dog']);
    expect(screen.getByRole('button', { name: 'Edit Buy oat milk' })).toHaveFocus();

    // Delete: Tab to the Delete button and press Enter.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete Buy oat milk' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(todoTitles()).toEqual(['Pay rent', 'Walk dog']);

    // Mark all: Shift+Tab back from the first row to the mark-all checkbox.
    screen.getByRole('checkbox', { name: 'Toggle Pay rent' }).focus();
    await user.tab({ shift: true });
    expect(screen.getByRole('checkbox', { name: 'Mark all as completed' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Toggle Pay rent' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Walk dog' })).toBeChecked();

    // Filters: Tab through the footer to the Active link and follow it with Enter.
    const filters = screen.getByRole('navigation', { name: 'Filters' });
    await tabTo(user, within(filters).getByRole('link', { name: 'Active' }));
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(window.location.hash).toBe('#/active');
    expect(screen.getByText('No active todos.')).toBeInTheDocument();

    // Clear completed: Tab on to the button and press Enter.
    await tabTo(user, screen.getByRole('button', { name: 'Clear completed' }));
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('list', { name: 'Todos' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Mark all as completed' }),
    ).not.toBeInTheDocument();
  });
});

/** Presses Tab until `target` has focus, failing if it is not in the Tab order. */
async function tabTo(user: ReturnType<typeof userEvent.setup>, target: HTMLElement): Promise<void> {
  for (let i = 0; i < 50 && document.activeElement !== target; i++) {
    await user.tab();
  }
  expect(target).toHaveFocus();
}
