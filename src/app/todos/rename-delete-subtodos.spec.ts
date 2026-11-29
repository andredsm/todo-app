import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { subtodoTitles, todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';
import { Todo } from './todo';

describe('Renaming Subtodos', () => {
  it('saves the trimmed title on Enter and returns focus to the edit button', async () => {
    const storage = await renderWith([tripWith(false, false)]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Book flights'));
    await user.clear(screen.getByRole('textbox', { name: 'Edit todo' }));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), '  Book trains  {Enter}');

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(subtodoTitles('Plan the trip')).toEqual(['Book trains', 'Book a hotel']);
    expect(screen.getByRole('button', { name: 'Edit Book trains' })).toHaveFocus();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          ...tripWith(false, false),
          subtodos: [
            { id: '1a', title: 'Book trains', completed: false },
            { id: '1b', title: 'Book a hotel', completed: false },
          ],
        },
      ],
    });
  });

  it('saves the title when the field loses focus', async () => {
    const storage = await renderWith([tripWith(true, false)]);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Edit Book a hotel' }));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), ' near the beach');
    await user.click(screen.getByRole('textbox', { name: 'New todo' }));

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel near the beach']);
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          ...tripWith(true, false),
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: '1b', title: 'Book a hotel near the beach', completed: false },
          ],
        },
      ],
    });
  });

  it('cancels on Escape, restoring the original title and focusing the edit button', async () => {
    const storage = await renderWith([tripWith(false, false)]);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Edit Book flights' }));
    await user.keyboard(' and trains{Escape}');

    expect(screen.queryByRole('textbox', { name: 'Edit todo' })).not.toBeInTheDocument();
    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.getByRole('button', { name: 'Edit Book flights' })).toHaveFocus();
    expect(storage.load()).toEqual({ status: 'ok', todos: [tripWith(false, false)] });
  });

  it.each([
    ['Enter', '   {Enter}'],
    ['blur', '   {Tab}'],
  ])('deletes the Subtodo when a blank title is saved by %s', async (_, keys) => {
    const storage = await renderWith([tripWith(false, true)]);
    const user = userEvent.setup();

    await user.dblClick(screen.getByText('Book a hotel'));
    await user.clear(screen.getByRole('textbox', { name: 'Edit todo' }));
    await user.type(screen.getByRole('textbox', { name: 'Edit todo' }), keys);

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights']);
    expect(screen.getByLabelText('0 of 1 subtodos completed')).toHaveTextContent('0/1');
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          ...tripWith(false, true),
          subtodos: [{ id: '1a', title: 'Book flights', completed: false }],
        },
      ],
    });
  });
});

describe('Deleting Subtodos', () => {
  it('removes a Subtodo with its labelled delete button and updates the progress summary', async () => {
    const storage = await renderWith([tripWith(true, false)]);
    const user = userEvent.setup();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');

    screen.getByRole('button', { name: 'Delete Book flights' }).focus();
    await user.keyboard('{Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book a hotel']);
    expect(screen.getByLabelText('0 of 1 subtodos completed')).toHaveTextContent('0/1');
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    // The existing rule for deleting a Todo: focus is not moved anywhere, so it leaves the
    // removed button for the page.
    expect(document.body).toHaveFocus();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          ...tripWith(true, false),
          subtodos: [{ id: '1b', title: 'Book a hotel', completed: false }],
        },
      ],
    });
  });

  it('leaves a plain Todo in its current state, with no summary, when the last Subtodo is deleted', async () => {
    const storage = await renderWith([
      {
        id: '1',
        title: 'Plan the trip',
        completed: true,
        subtodos: [{ id: '1a', title: 'Book flights', completed: true }],
      },
    ]);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Delete Book flights' }));

    expect(subtodoTitles('Plan the trip')).toEqual([]);
    expect(
      screen.queryByRole('list', { name: 'Subtodos of Plan the trip' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/subtodos completed/)).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '1', title: 'Plan the trip', completed: true, subtodos: [] }],
    });
  });

  it('completes the Parent Todo when its only Active Subtodo is deleted', async () => {
    const storage = await renderWith([tripWith(true, false)]);
    const user = userEvent.setup();
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Delete Book a hotel' }));

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).toBeChecked();
    expect(screen.getByLabelText('1 of 1 subtodos completed')).toHaveTextContent('1/1');
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: true,
          subtodos: [{ id: '1a', title: 'Book flights', completed: true }],
        },
      ],
    });
  });
});

describe('Deleting a Parent Todo', () => {
  it('removes the Todo and all its Subtodos, also from storage', async () => {
    const storage = await renderWith([
      tripWith(true, false),
      { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
    ]);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Delete Plan the trip' }));

    expect(todoTitles()).toEqual(['Pay rent']);
    expect(screen.queryByText('Book flights')).not.toBeInTheDocument();
    expect(screen.queryByText('Book a hotel')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [{ id: '2', title: 'Pay rent', completed: false, subtodos: [] }],
    });
  });
});

/** "Plan the trip" with the Subtodos "Book flights" and "Book a hotel" in the given states. */
function tripWith(flights: boolean, hotel: boolean): Todo {
  return {
    id: '1',
    title: 'Plan the trip',
    completed: flights && hotel,
    subtodos: [
      { id: '1a', title: 'Book flights', completed: flights },
      { id: '1b', title: 'Book a hotel', completed: hotel },
    ],
  };
}

async function renderWith(todos: Todo[]) {
  const storage = new InMemoryTodoStorage(todos);
  await renderApp({ storage });
  return storage;
}
