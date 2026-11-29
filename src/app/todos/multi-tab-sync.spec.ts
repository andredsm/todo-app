import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Multi-tab sync', () => {
  it('shows the list another tab saved', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
    });

    storage.simulateExternalChange([
      { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    await fixture.whenStable();

    expect(todoTitles()).toEqual(['Buy milk', 'Pay rent']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Buy milk' })).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
  });

  it('keeps an edit open, with its draft, while the list refreshes behind it', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Buy milk'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' and eggs');

    storage.simulateExternalChange([
      { id: '1', title: 'Buy cheese', completed: true, subtodos: [] },
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    await fixture.whenStable();

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk and eggs');
    expect(screen.getByRole('checkbox', { name: 'Toggle Pay rent' })).toBeInTheDocument();

    await user.keyboard('{Enter}');

    expect(todoTitles()).toEqual(['Buy milk and eggs', 'Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        { id: '1', title: 'Buy milk and eggs', completed: true, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ],
    });
  });

  it.each([
    ['Enter', '{Enter}'],
    ['blur', '{Tab}'],
  ])('quietly discards a draft saved by %s after another tab deleted its Todo', async (_, keys) => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Buy milk'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' and eggs');

    storage.simulateExternalChange([
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    await fixture.whenStable();

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk and eggs');

    await user.keyboard(keys);

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '2', title: 'Pay rent', completed: false, subtodos: [] }],
    });
  });

  it('keeps an edit open even when another tab deleted every Todo', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Buy milk'));

    storage.simulateExternalChange([]);
    await fixture.whenStable();

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveValue('Buy milk');

    await user.keyboard('{Enter}');

    expect(screen.queryByRole('list', { name: 'Todos' })).not.toBeInTheDocument();
    expect(storage.load()).toEqual({ status: 'ok', todos: [] });
  });
});
