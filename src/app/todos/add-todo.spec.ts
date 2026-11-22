import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Adding Todos', () => {
  it('focuses the labelled new-Todo input on load', async () => {
    await renderApp();

    expect(screen.getByRole('textbox', { name: 'New todo' })).toHaveFocus();
  });

  it('adds a trimmed Todo on Enter and clears the input', async () => {
    await renderApp();
    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: 'New todo' });

    await user.type(input, '  Buy milk  {Enter}');

    expect(todoTitles()).toEqual(['Buy milk']);
    expect(input).toHaveValue('');
  });

  it('ignores Enter on a blank or whitespace-only input', async () => {
    await renderApp();
    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: 'New todo' });

    await user.type(input, '{Enter}');
    await user.type(input, '   {Enter}');

    expect(todoTitles()).toEqual([]);
  });

  it('appends new Todos to the bottom of the list', async () => {
    await renderApp();
    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: 'New todo' });

    await user.type(input, 'First{Enter}');
    await user.type(input, 'Second{Enter}');

    expect(todoTitles()).toEqual(['First', 'Second']);
  });

  it('saves each new Todo as Active with a generated id', async () => {
    const storage = new InMemoryTodoStorage();
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk{Enter}');

    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: expect.stringMatching(UUID), title: 'Buy milk', completed: false }],
    });
  });

  it('restores saved Todos on load', async () => {
    const storage = new InMemoryTodoStorage([
      { id: '1', title: 'Walk the dog', completed: false },
      { id: '2', title: 'Pay rent', completed: true },
    ]);

    await renderApp({ storage });

    expect(todoTitles()).toEqual(['Walk the dog', 'Pay rent']);
  });
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function todoTitles(): string[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent?.trim() ?? '');
}
