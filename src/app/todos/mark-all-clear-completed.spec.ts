import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Mark all', () => {
  it('completes every Todo when any are Active', async () => {
    const storage = new InMemoryTodoStorage([
      { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Mark all as completed' }));

    expect(screen.getByRole('checkbox', { name: 'Toggle Buy milk' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Pay rent' })).toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
      ],
    });
  });

  it('makes every Todo Active again when all are already completed', async () => {
    const storage = new InMemoryTodoStorage([
      { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Mark all as completed' }));

    expect(screen.getByRole('checkbox', { name: 'Toggle Buy milk' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Pay rent' })).not.toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ],
    });
  });

  it('is checked only while every Todo is completed', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    const markAll = screen.getByRole('checkbox', { name: 'Mark all as completed' });
    expect(markAll).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Pay rent' }));
    expect(markAll).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));
    expect(markAll).not.toBeChecked();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Walk the dog{Enter}');
    await user.click(markAll);
    expect(markAll).toBeChecked();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Water plants{Enter}');
    expect(markAll).not.toBeChecked();
  });

  it('is hidden when there are no Todos and appears with the first one', async () => {
    await renderApp();
    const user = userEvent.setup();
    expect(
      screen.queryByRole('checkbox', { name: 'Mark all as completed' }),
    ).not.toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk{Enter}');
    expect(screen.getByRole('checkbox', { name: 'Mark all as completed' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));
    expect(
      screen.queryByRole('checkbox', { name: 'Mark all as completed' }),
    ).not.toBeInTheDocument();
  });
});

describe('Clear completed', () => {
  it('removes every completed Todo and keeps the Active ones', async () => {
    const storage = new InMemoryTodoStorage([
      { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      { id: '3', title: 'Walk the dog', completed: true, subtodos: [] },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Clear completed' }));

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '2', title: 'Pay rent', completed: false, subtodos: [] }],
    });
  });

  it('is shown only while at least one Todo is completed', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    expect(screen.queryByRole('button', { name: 'Clear completed' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));
    expect(screen.getByRole('button', { name: 'Clear completed' })).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));
    expect(screen.queryByRole('button', { name: 'Clear completed' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));
    await user.click(screen.getByRole('button', { name: 'Clear completed' }));
    expect(screen.queryByRole('button', { name: 'Clear completed' })).not.toBeInTheDocument();
  });
});
