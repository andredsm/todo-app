import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/render-app';
import { subtodoTitles, todoTitles } from '../../testing/todo-titles';
import { InMemoryTodoStorage } from './in-memory-todo-storage';

describe('Adding Subtodos', () => {
  it('adds several Subtodos in a row under the parent, in typed order, keeping the field focused', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    const field = screen.getByRole('textbox', { name: 'Add a subtodo' });
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute('placeholder', 'Add a subtodo');
    await user.keyboard('Book flights{Enter}Book a hotel{Enter}Rent a car{Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel', 'Rent a car']);
    expect(subtodoTitles('Pay rent')).toEqual([]);
    expect(todoTitles()).toEqual(['Plan the trip', 'Pay rent']);
    expect(field).toHaveFocus();
    expect(field).toHaveValue('');
  });

  it('trims titles and ignores blank or whitespace-only input', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('{Enter}   {Enter}  Book flights  {Enter}');

    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights']);
  });

  it('closes the field on Esc and returns focus to the "add subtodo" button', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();
    const addSubtodo = screen.getByRole('button', { name: 'Add subtodo to Plan the trip' });

    await user.click(addSubtodo);
    await user.keyboard('Book fli{Escape}');

    expect(screen.queryByRole('textbox', { name: 'Add a subtodo' })).not.toBeInTheDocument();
    expect(addSubtodo).toHaveFocus();
    expect(subtodoTitles('Plan the trip')).toEqual([]);
  });

  it('gives Subtodo rows no "add subtodo" button', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book flights{Enter}');

    expect(screen.getByRole('checkbox', { name: 'Toggle Book flights' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add subtodo to Book flights' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Add subtodo to / })).toHaveLength(1);
  });

  it('shows a progress summary on a Parent Todo, and none on a Todo without Subtodos', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        { id: '1', title: 'Plan the trip', completed: false, subtodos: [] },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ]),
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add subtodo to Plan the trip' }));
    await user.keyboard('Book flights{Enter}Book a hotel{Enter}');

    const summary = screen.getByLabelText('0 of 2 subtodos completed');
    expect(summary).toHaveTextContent('0/2');
    expect(screen.getAllByLabelText(/subtodos completed$/)).toHaveLength(1);
  });

  it('restores Subtodos saved in storage, with their progress', async () => {
    await renderApp({
      storage: new InMemoryTodoStorage([
        {
          id: '1',
          title: 'Plan the trip',
          completed: false,
          subtodos: [
            { id: '1a', title: 'Book flights', completed: true },
            { id: '1b', title: 'Book a hotel', completed: false },
          ],
        },
        { id: '2', title: 'Pay rent', completed: false, subtodos: [] },
      ]),
    });

    expect(todoTitles()).toEqual(['Plan the trip', 'Pay rent']);
    expect(subtodoTitles('Plan the trip')).toEqual(['Book flights', 'Book a hotel']);
    expect(screen.getByRole('checkbox', { name: 'Toggle Book flights' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Toggle Book a hotel' })).not.toBeChecked();
    expect(screen.getByLabelText('1 of 2 subtodos completed')).toHaveTextContent('1/2');
  });
});
