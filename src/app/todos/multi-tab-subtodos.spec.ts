import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { subtodoTitles, todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';
import { Subtodo, Todo } from './todo';

/** "Plan the trip" with the given Subtodos, Completed exactly when they all are. */
function trip(subtodos: Subtodo[]): Todo {
  return {
    id: '1',
    title: 'Plan the trip',
    completed: subtodos.length > 0 && subtodos.every((subtodo) => subtodo.completed),
    subtodos,
  };
}

const payRent: Todo = { id: '2', title: 'Pay rent', completed: false, subtodos: [] };

describe('Multi-tab sync with Subtodos', () => {
  it("shows another tab's new and toggled Subtodos, with the summary and items left updated", async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        trip([{ id: '1a', title: 'Book flights', completed: false }]),
        payRent,
      ]),
    });

    storage.simulateExternalChange([
      trip([
        { id: '1a', title: 'Book flights', completed: true },
        { id: '1b', title: 'Book a hotel', completed: true },
      ]),
      payRent,
    ]);
    await fixture.whenStable();

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Book flights' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).toBeChecked();
    expect(screen.getByLabelText('2 of 2 subtodos completed')).toHaveTextContent('2/2');
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
    expect(todoTitles()).toEqual(['Plan the trip', 'Pay rent']);
  });

  it('keeps a Subtodo rename open, with its draft and focus, while the list refreshes behind it', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        trip([{ id: '1a', title: 'Book flights', completed: false }]),
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Book flights'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' to Rome');

    storage.simulateExternalChange([
      trip([
        { id: '1a', title: 'Book trains', completed: true },
        { id: '1b', title: 'Book a hotel', completed: false },
      ]),
      payRent,
    ]);
    await fixture.whenStable();

    const field = screen.getByRole('textbox', { name: 'Edit todo' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Book flights to Rome');
    expect(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' })).toBeInTheDocument();

    await user.keyboard('{Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights to Rome', 'Book a hotel']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        trip([
          { id: '1a', title: 'Book flights to Rome', completed: true },
          { id: '1b', title: 'Book a hotel', completed: false },
        ]),
        payRent,
      ],
    });
  });

  it('keeps a Subtodo rename open while another tab moves its parent out of the Filter', async () => {
    const { storage, fixture } = await renderApp({
      url: '/active',
      storage: new InMemoryTodoStorage([
        trip([{ id: '1a', title: 'Book flights', completed: false }]),
        payRent,
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Book flights'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' to Rome');

    storage.simulateExternalChange([
      trip([{ id: '1a', title: 'Book flights', completed: true }]),
      payRent,
    ]);
    await fixture.whenStable();

    const field = screen.getByRole('textbox', { name: 'Edit todo' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Book flights to Rome');

    await user.keyboard('{Enter}');

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [trip([{ id: '1a', title: 'Book flights to Rome', completed: true }]), payRent],
    });
  });
  it.each([
    ['Enter', '{Enter}'],
    ['blur', '{Tab}'],
  ])(
    'quietly discards a Subtodo rename saved by %s after another tab deleted the Subtodo',
    async (_, keys) => {
      const { storage, fixture } = await renderApp({
        storage: new InMemoryTodoStorage([
          trip([
            { id: '1a', title: 'Book flights', completed: false },
            { id: '1b', title: 'Book a hotel', completed: true },
          ]),
        ]),
      });
      const user = userEvent.setup();
      await user.dblClick(screen.getByText('Book flights'));
      await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' to Rome');

      storage.simulateExternalChange([
        trip([{ id: '1b', title: 'Book a hotel', completed: true }]),
      ]);
      await fixture.whenStable();

      const field = screen.getByRole('textbox', { name: 'Edit todo' });
      expect(field).toHaveFocus();
      expect(field).toHaveValue('Book flights to Rome');

      await user.keyboard(keys);

      expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
      expect(subtodoTitles('Plan the trip')).toEqual(['Book a hotel']);
      expect(storage.load()).toEqual({
        status: 'ok',
        todos: [trip([{ id: '1b', title: 'Book a hotel', completed: true }])],
      });
    },
  );

  it('quietly discards a Subtodo rename saved after another tab deleted its parent', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        trip([{ id: '1a', title: 'Book flights', completed: false }]),
        payRent,
      ]),
    });
    const user = userEvent.setup();
    await user.dblClick(screen.getByText('Book flights'));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' to Rome');

    storage.simulateExternalChange([payRent]);
    await fixture.whenStable();

    const field = screen.getByRole('textbox', { name: 'Edit todo' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Book flights to Rome');

    await user.keyboard('{Enter}');

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({ status: 'ok', todos: [payRent] });
  });
  it('keeps an open "add subtodo" field, with its text and focus, while its parent is kept', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([trip([]), payRent]),
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book a hot');

    storage.simulateExternalChange([
      {
        ...trip([{ id: '1a', title: 'Book flights', completed: false }]),
        title: 'Plan the holiday',
      },
    ]);
    await fixture.whenStable();

    const field = screen.getByRole('textbox', { name: 'Add a subtodo' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Book a hot');

    await user.keyboard('el{Enter}');

    expect(subtodoTitles('Plan the holiday')).toEqual(['Book flights', 'Book a hotel']);
  });

  it('keeps an open "add subtodo" field while another tab moves its parent out of the Filter', async () => {
    const { storage, fixture } = await renderApp({
      url: '/active',
      storage: new InMemoryTodoStorage([
        trip([{ id: '1a', title: 'Book flights', completed: false }]),
        payRent,
      ]),
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book a hot');

    storage.simulateExternalChange([
      trip([{ id: '1a', title: 'Book flights', completed: true }]),
      payRent,
    ]);
    await fixture.whenStable();

    const field = screen.getByRole('textbox', { name: 'Add a subtodo' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Book a hot');

    await user.keyboard('el{Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();

    await user.keyboard('{Escape}');

    expect(todoTitles()).toEqual(['Plan the trip', 'Pay rent']);
  });

  it('closes an open "add subtodo" field, dropping its text, when another tab deletes its parent', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([trip([]), payRent]),
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book a hot');

    storage.simulateExternalChange([payRent]);
    await fixture.whenStable();

    expect(screen.queryByRole('textbox', { name: 'Add a subtodo' })).not.toBeInTheDocument();
    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({ status: 'ok', todos: [payRent] });
  });

  it('closes an open "add subtodo" field when another tab deletes its parent while it is being renamed', async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([trip([]), payRent]),
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book a hot');
    await user.dblClick(screen.getByText('Plan the trip'));

    storage.simulateExternalChange([payRent]);
    await fixture.whenStable();

    expect(screen.getByRole('textbox', { name: 'Edit todo' })).toHaveFocus();
    expect(screen.queryByRole('textbox', { name: 'Add a subtodo' })).not.toBeInTheDocument();

    await user.keyboard('{Enter}');

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(storage.load()).toEqual({ status: 'ok', todos: [payRent] });
  });
});
