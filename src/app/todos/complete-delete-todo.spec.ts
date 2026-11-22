import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Completing Todos', () => {
  it('marks a Todo completed and back to active with its labelled checkbox', async () => {
    const storage = new InMemoryTodoStorage([{ id: '1', title: 'Buy milk', completed: false }]);
    await renderApp({ storage });
    const user = userEvent.setup();
    const checkbox = screen.getByRole('checkbox', { name: 'Toggle Buy milk' });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '1', title: 'Buy milk', completed: true }],
    });

    await user.click(checkbox);

    expect(checkbox).not.toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '1', title: 'Buy milk', completed: false }],
    });
  });
});

describe('Deleting Todos', () => {
  it('removes a Todo with its labelled delete button', async () => {
    const storage = new InMemoryTodoStorage([
      { id: '1', title: 'Buy milk', completed: false },
      { id: '2', title: 'Pay rent', completed: true },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '2', title: 'Pay rent', completed: true }],
    });
  });
});

describe('Items-left count', () => {
  it('counts Active Todos in a polite live region, with correct pluralisation', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false },
        { id: '2', title: 'Pay rent', completed: false },
        { id: '3', title: 'Walk the dog', completed: true },
      ]),
    });
    const user = userEvent.setup();
    const count = screen.getByRole('status');
    expect(count).toHaveAttribute('aria-live', 'polite');
    expect(count).toHaveTextContent('2 items left');

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));
    expect(count).toHaveTextContent('1 item left');

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Pay rent' }));
    expect(count).toHaveTextContent('0 items left');
  });

  it('updates the count when a Todo is added or deleted', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([{ id: '1', title: 'Buy milk', completed: false }]),
    });
    const user = userEvent.setup();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Pay rent{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('2 items left');

    await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
  });
});

describe('Footer visibility', () => {
  it('is hidden when there are no Todos', async () => {
    await renderApp();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('appears with the first Todo and disappears when the last is deleted', async () => {
    await renderApp();
    const user = userEvent.setup();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');

    await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

function todoTitles(): string[] {
  const list = screen.queryByRole('list', { name: 'Todos' });
  if (!list) return [];
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent?.trim() ?? '');
}
