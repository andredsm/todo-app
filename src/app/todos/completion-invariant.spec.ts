import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { subtodoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Completing Subtodos', () => {
  it('ticks and unticks a Subtodo, updating the progress summary and storage', async () => {
    const storage = new InMemoryTodoStorage([
      {
        id: '1',
        title: 'Plan the trip',
        completed: false,
        subtodos: [
          { id: '1a', title: 'Book flights', completed: false },
          { id: '1b', title: 'Book a hotel', completed: false },
        ],
      },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();
    const flights = screen.getByRole('checkbox', { name: 'Toggle Book flights' });

    await user.click(flights);

    expect(flights).toBeChecked();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: '1b', title: 'Book a hotel', completed: false },
          ],
        },
      ],
    });

    await user.click(flights);

    expect(flights).not.toBeChecked();
    expect(screen.getByLabelText('0 of 2 subtodos completed')).toHaveTextContent('0/2');
  });
});

describe('Completion invariant', () => {
  it('completes the Parent Todo when its last Active Subtodo is completed', async () => {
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
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' }));

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).toBeChecked();
    expect(screen.getByLabelText('2 of 2 subtodos completed')).toHaveTextContent('2/2');
    expect(screen.getByRole('status')).toHaveTextContent('0 items left');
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
      ],
    });
  });

  it('completes all Subtodos when the Parent Todo is ticked, and reactivates them all when unticked', async () => {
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
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();
    const parent = screen.getByRole('checkbox', { name: 'Toggle Plan the trip' });
    const flights = screen.getByRole('checkbox', { name: 'Toggle Book flights' });
    const hotel = screen.getByRole('checkbox', { name: 'Toggle Book a hotel' });

    await user.click(parent);

    expect(parent).toBeChecked();
    expect(flights).toBeChecked();
    expect(hotel).toBeChecked();
    expect(screen.getByLabelText('2 of 2 subtodos completed')).toHaveTextContent('2/2');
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
      ],
    });

    await user.click(parent);

    expect(parent).not.toBeChecked();
    expect(flights).not.toBeChecked();
    expect(hotel).not.toBeChecked();
    expect(screen.getByLabelText('0 of 2 subtodos completed')).toHaveTextContent('0/2');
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
      ],
    });
  });

  it('reactivates a Completed Parent Todo when one of its Subtodos is unticked', async () => {
    const storage = new InMemoryTodoStorage([
      {
        id: '1',
        title: 'Plan the trip',
        completed: true,
        subtodos: [
          { id: '1a', title: 'Book flights', completed: true },
          { id: '1b', title: 'Book a hotel', completed: true },
        ],
      },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('checkbox', { name: 'Toggle Book flights' }));

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' })).toBeChecked();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: false },
            { id: '1b', title: 'Book a hotel', completed: true },
          ],
        },
      ],
    });
  });

  it('reactivates a Completed Parent Todo when a Subtodo is added to it, showing the new one Active', async () => {
    const storage = new InMemoryTodoStorage([
      {
        id: '1',
        title: 'Plan the trip',
        completed: true,
        subtodos: [{ id: '1a', title: 'Book flights', completed: true }],
      },
    ]);
    await renderApp({ storage });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Rent a car{Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Rent a car']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Rent a car' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');
    expect(storage.load()).toEqual({
      status: 'ok',
      todos: [
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: expect.any(String), title: 'Rent a car', completed: false },
          ],
        },
      ],
    });
  });

  it('turns a Completed Todo without Subtodos into an Active Parent Todo when a Subtodo is added', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: true, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book flights{Enter}');

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    expect(screen.getByLabelText('0 of 1 subtodos completed')).toHaveTextContent('0/1');
  });
});

describe('Completion invariant on data from storage', () => {
  it('shows a stored Parent Todo as Active when it is marked Completed but has an Active Subtodo', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        {
          id: '1',
          title: 'Plan the trip',
          completed: true,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: '1b', title: 'Book a hotel', completed: false },
          ],
        },
      ]),
    });

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).not.toBeChecked();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');
    expect(screen.getByRole('status')).toHaveTextContent('1 item left');
  });

  it("shows another tab's Parent Todo as Completed when it is marked Active but all its Subtodos are Completed", async () => {
    const { storage, fixture } = await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
      ]),
    });

    storage.simulateExternalChange([
      {
        id: '1',
        title: 'Plan the trip',
        completed: false,
        subtodos: [
          { id: '1a', title: 'Book flights', completed: true },
          { id: '1b', title: 'Book a hotel', completed: true },
        ],
      },
    ]);
    await fixture.whenStable();

    expect(screen.getByRole('checkbox', { name: 'Toggle Plan the trip' })).toBeChecked();
    expect(screen.getByLabelText('2 of 2 subtodos completed')).toHaveTextContent('2/2');
    expect(screen.getByRole('status')).toHaveTextContent('0 items left');
  });
});
