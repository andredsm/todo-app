import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { subtodoTitles, todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';
import { Todo } from './todo';

/** An Active parent with one Completed and one Active Subtodo, and a Completed parent. */
const activeAndCompletedParents = (): Todo[] => [
  {
    id: '1',
    title: 'Plan the trip',
    completed: false,
    subtodos: [
      { id: '1a', title: 'Book flights', completed: true },
      { id: '1b', title: 'Book a hotel', completed: false },
    ],
  },
  {
    id: '2',
    title: 'Move house',
    completed: true,
    subtodos: [
      { id: '2a', title: 'Pack boxes', completed: true },
      { id: '2b', title: 'Hire a van', completed: true },
    ],
  },
];

describe('Items left with Subtodos', () => {
  it('counts only top-level Todos', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: false },
            { id: '1b', title: 'Book a hotel', completed: false },
            { id: '1c', title: 'Pack', completed: false },
          ],
        },
      ]),
    });

    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
  });
});

describe('Mark all with Subtodos', () => {
  it('completes every Todo and Subtodo, and unchecking Mark all reactivates them all', async () => {
    const storage = new InMemoryTodoStorage([
      {
        id: '1',
        title: 'Plan the trip',
        completed: false,
        subtodos: [
          { id: '1a', title: 'Book flights', completed: true },
          { id: '1b', title: 'Book a hotel', completed: false },
        ],
      },
      { id: '2', title: 'Buy milk', completed: false, subtodos: [] },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();
    const markAll = screen.getByRole('checkbox', { name: 'Mark all as completed' });

    await user.click(markAll);

    for (const title of ['Plan the trip', 'Book flights', 'Book a hotel', 'Buy milk']) {
      expect(screen.getByRole('checkbox', { name: `Toggle ${title}` })).toBeChecked();
    }
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: true,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: '1b', title: 'Book a hotel', completed: true },
          ],
        },
        { id: '2', title: 'Buy milk', completed: true, subtodos: [] },
      ],
    });

    await user.click(markAll);

    for (const title of ['Plan the trip', 'Book flights', 'Book a hotel', 'Buy milk']) {
      expect(screen.getByRole('checkbox', { name: `Toggle ${title}` })).not.toBeChecked();
    }
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: false },
            { id: '1b', title: 'Book a hotel', completed: false },
          ],
        },
        { id: '2', title: 'Buy milk', completed: false, subtodos: [] },
      ],
    });
  });
});

describe('Mark all checked state with Subtodos', () => {
  it('tracks the top-level Todos, so it is checked once the last Subtodo completes its parent', async () => {
    await renderApp({ storage: new InMemoryTodoStorage(activeAndCompletedParents()) });
    const user = userEvent.setup();
    const markAll = screen.getByRole('checkbox', { name: 'Mark all as completed' });
    expect(markAll).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' }));
    expect(markAll).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Pack boxes' }));
    expect(markAll).not.toBeChecked();
  });
});

describe('Clear completed with Subtodos', () => {
  it('removes a Completed parent with its Subtodos and keeps the Completed Subtodos of an Active parent', async () => {
    const storage = new InMemoryTodoStorage(activeAndCompletedParents());
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Clear completed' }));

    expect(todoTitles()).toEqual(['Plan the trip']);
    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.queryByText('Pack boxes')).not.toBeInTheDocument();
    expect(storage.load()).toEqual({ status: 'ok', todos: [activeAndCompletedParents()[0]] });
  });

  it('is hidden when only Subtodos of Active parents are Completed', async () => {
    const [activeParent] = activeAndCompletedParents();
    await renderApp({ storage: new InMemoryTodoStorage([activeParent]) });

    expect(screen.queryByRole('button', { name: 'Clear completed' })).not.toBeInTheDocument();
  });
});

describe('Filters with Subtodos', () => {
  it('shows an Active parent under Active with all its Subtodos, Completed ones included', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage(activeAndCompletedParents()),
      url: '/active',
    });

    expect(todoTitles()).toEqual(['Plan the trip']);
    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Book flights' })).toBeChecked();
  });

  it('leaves an Active parent with a Completed Subtodo out of Completed, and shows a Completed parent with all its Subtodos', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage(activeAndCompletedParents()),
      url: '/completed',
    });

    expect(todoTitles()).toEqual(['Move house']);
    expect(subtodoTitles('Move house')).toEqual(['Pack boxes', 'Hire a van']);
  });

  it('shows the empty-Filter message when no top-level Todo matches, even if a Subtodo would', async () => {
    const [activeParent] = activeAndCompletedParents();
    await renderApp({ storage: new InMemoryTodoStorage([activeParent]), url: '/completed' });

    expect(screen.getByText('No completed todos.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Todos' })).not.toBeInTheDocument();
  });
});
