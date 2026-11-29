import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';
import { Todo } from './todo';

describe('Editing Todos', () => {
  it('enters edit mode on double-click with a focused, pre-filled field', async () => {
    await renderWith([{ id: '1', title: 'Buy milk', completed: false, subtodos: [] }]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Buy milk'));

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk');
  });

  it('saves the trimmed title on Enter and persists it', async () => {
    const storage = await renderWith([
      { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Buy milk'));
    await user.clear(screen.getByRole('textbox', { name: 'Edit todo' }));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), '  Buy oat milk  {Enter}');

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(todoTitles()).toEqual(['Buy oat milk', 'Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        { id: '1', title: 'Buy oat milk', completed: true, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ],
    });
  });

  it('saves the title when the field loses focus', async () => {
    const storage = await renderWith([
      { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
    ]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Buy milk'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' and eggs');
    await user.click(screen.getByRole('textbox', { name: 'New todo' }));

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(todoTitles()).toEqual(['Buy milk and eggs']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '1', title: 'Buy milk and eggs', completed: false, subtodos: [] }],
    });
  });

  it('cancels on Escape, restoring the original title', async () => {
    const storage = await renderWith([
      { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
    ]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Buy milk'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' and eggs{Escape}');

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(todoTitles()).toEqual(['Buy milk']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '1', title: 'Buy milk', completed: false, subtodos: [] }],
    });
  });

  it.each([
    ['Enter', '   {Enter}'],
    ['blur', '   {Tab}'],
  ])('deletes the Todo when a blank title is saved by %s', async (_, keys) => {
    const storage = await renderWith([
      { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Buy milk'));
    await user.clear(screen.getByRole('textbox', { name: 'Edit todo' }));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), keys);

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '2', title: 'Pay rent', completed: false, subtodos: [] }],
    });
  });

  it('can be started from the keyboard with the edit button', async () => {
    await renderWith([{ id: '1', title: 'Buy milk', completed: false, subtodos: [] }]);
    const user = userEvent.setup();

    screen.getByRole('button', { name: 'Edit Buy milk' }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk');
  });

  it('returns focus to the edit button after saving or cancelling with the keyboard', async () => {
    await renderWith([{ id: '1', title: 'Buy milk', completed: false, subtodos: [] }]);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Edit Buy milk' }));
    await user.keyboard(' and eggs{Enter}');
    expect(screen.getByRole('button', { name: 'Edit Buy milk and eggs' })).toHaveFocus();

    await user.keyboard('{Enter}{Escape}');
    expect(screen.getByRole('button', { name: 'Edit Buy milk and eggs' })).toHaveFocus();
  });
});

async function renderWith(todos: Todo[]) {
  const storage = new InMemoryTodoStorage(todos);
  await renderApp({ storage });
  return storage;
}
