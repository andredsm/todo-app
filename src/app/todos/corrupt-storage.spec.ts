import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Starting with corrupt stored data', () => {
  it('starts empty and leaves the stored data alone until the first change', async () => {
    const storage = InMemoryTodoStorage.withCorruptData();

    await renderApp({ storage });

    expect(screen.queryByRole('list', { name: 'Todos' })).not.toBeInTheDocument();
    expect(storage.load()).toEqual({ status: 'corrupt' });
  });

  it('stays usable: the first new Todo is shown and replaces the corrupt data', async () => {
    const storage = InMemoryTodoStorage.withCorruptData();
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk{Enter}');

    expect(todoTitles()).toEqual(['Buy milk']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: expect.any(String), title: 'Buy milk', completed: false, subtodos: [] }],
    });
  });
});
