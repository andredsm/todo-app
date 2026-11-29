import { screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

const seeded = () =>
  new InMemoryTodoStorage([
    { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
    { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
    { id: '3', title: 'Walk the dog', completed: false, subtodos: [] },
  ]);

describe('Filters', () => {
  it('shows only Active Todos after following the Active link', async () => {
    const { fixture } = await renderApp({ storage: seeded() });
    const user = userEvent.setup();

    await user.click(filterLink('Active'));
    await fixture.whenStable();

    expect(todoTitles()).toEqual(['Buy milk', 'Walk the dog']);
    expect(window.location.hash).toBe('#/active');
    expect(filterLink('Active')).toHaveAttribute('aria-current', 'page');
    expect(filterLink('All')).not.toHaveAttribute('aria-current');
  });

  it('shows only Completed Todos after following the Completed link, and all again via All', async () => {
    const { fixture } = await renderApp({ storage: seeded() });
    const user = userEvent.setup();
    expect(filterLink('All')).toHaveAttribute('aria-current', 'page');

    await user.click(filterLink('Completed'));
    await fixture.whenStable();

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(window.location.hash).toBe('#/completed');
    expect(filterLink('Completed')).toHaveAttribute('aria-current', 'page');

    await user.click(filterLink('All'));
    await fixture.whenStable();

    expect(todoTitles()).toEqual(['Buy milk', 'Pay rent', 'Walk the dog']);
    expect(window.location.hash).toBe('#/');
    expect(filterLink('All')).toHaveAttribute('aria-current', 'page');
    expect(filterLink('Completed')).not.toHaveAttribute('aria-current');
  });

  it('starts on the Filter in the URL', async () => {
    await renderApp({ storage: seeded(), url: '/completed' });

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(filterLink('Completed')).toHaveAttribute('aria-current', 'page');
  });

  it('follows the URL hash when it changes, as with back and forward', async () => {
    await renderApp({ storage: seeded(), url: '/active' });

    window.location.hash = '#/completed';

    await waitFor(() => expect(todoTitles()).toEqual(['Pay rent']));
    expect(filterLink('Completed')).toHaveAttribute('aria-current', 'page');
  });

  it('falls back to All on an unknown route', async () => {
    const { fixture } = await renderApp({ storage: seeded(), url: '/nonsense' });
    await fixture.whenStable();

    expect(window.location.hash).toBe('#/');
    expect(todoTitles()).toEqual(['Buy milk', 'Pay rent', 'Walk the dog']);
    expect(filterLink('All')).toHaveAttribute('aria-current', 'page');
  });

  it('removes a Todo from the Active Filter as soon as it is Completed', async () => {
    const { storage } = await renderApp({ storage: seeded(), url: '/active' });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));

    expect(todoTitles()).toEqual(['Walk the dog']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        { id: '1', title: 'Buy milk', completed: true, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: true, subtodos: [] },
        { id: '3', title: 'Walk the dog', completed: false, subtodos: [] },
      ],
    });
  });

  it('removes a Todo from the Completed Filter as soon as it is made Active', async () => {
    await renderApp({ storage: seeded(), url: '/completed' });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Pay rent' }));

    expect(todoTitles()).toEqual([]);
  });

  it('shows a newly added Todo under the Active Filter but not the Completed Filter', async () => {
    const { fixture } = await renderApp({ storage: seeded(), url: '/completed' });
    const user = userEvent.setup();

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Call mum{Enter}');
    expect(todoTitles()).toEqual(['Pay rent']);

    await user.click(filterLink('Active'));
    await fixture.whenStable();
    expect(todoTitles()).toEqual(['Buy milk', 'Walk the dog', 'Call mum']);
  });

  it('never persists the Filter', async () => {
    const storage = seeded();
    const before = storage.load();
    const { fixture } = await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(filterLink('Completed'));
    await fixture.whenStable();

    expect(storage.load()).toEqual(before);
  });
});

describe('Empty Filter messages', () => {
  it('says "No active todos." when every Todo is completed', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Pay rent', completed: true, subtodos: [] },
      ]),
      url: '/active',
    });

    expect(screen.getByText('No active todos.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Todos' })).not.toBeInTheDocument();
  });

  it('says "No completed todos." when no Todo is completed', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
      url: '/completed',
    });

    expect(screen.getByText('No completed todos.')).toBeInTheDocument();
  });

  it('appears as soon as the last matching Todo leaves the Filter', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Buy milk', completed: false, subtodos: [] },
      ]),
      url: '/active',
    });
    const user = userEvent.setup();
    expect(screen.queryByText('No active todos.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Buy milk' }));

    expect(screen.getByText('No active todos.')).toBeInTheDocument();
  });

  it('shows no message and no Filters when there are no Todos at all', async () => {
    await renderApp({ url: '/active' });

    expect(screen.queryByText('No active todos.')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Filters' })).not.toBeInTheDocument();
  });
});

function filterLink(name: string): HTMLElement {
  return within(screen.getByRole('navigation', { name: 'Filters' })).getByRole('link', { name });
}
