import { LocalStorageTodoStorage } from './local-storage-todo-storage';
import { Todo } from './todo';

const todos: Todo[] = [
  { id: 'a', title: 'Walk the dog', completed: false },
  { id: 'b', title: 'Pay rent', completed: true },
];

describe('LocalStorageTodoStorage', () => {
  beforeEach(() => localStorage.clear());

  it('loads an empty list when nothing is stored', () => {
    expect(new LocalStorageTodoStorage(localStorage).load()).toEqual({ status: 'ok', todos: [] });
  });

  it('saves { version: 1, todos } under "todos:v1"', () => {
    new LocalStorageTodoStorage(localStorage).save(todos);

    expect(JSON.parse(localStorage.getItem('todos:v1') ?? 'null')).toEqual({ version: 1, todos });
  });

  it('restores what was saved', () => {
    new LocalStorageTodoStorage(localStorage).save(todos);

    expect(new LocalStorageTodoStorage(localStorage).load()).toEqual({ status: 'ok', todos });
  });
});
