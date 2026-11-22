import { LocalStorageTodoStorage } from './local-storage-todo-storage';
import { Todo } from './todo';

const todos: Todo[] = [
  { id: 'a', title: 'Walk the dog', completed: false },
  { id: 'b', title: 'Pay rent', completed: true },
];

describe('LocalStorageTodoStorage', () => {
  beforeEach(() => localStorage.clear());

  it('loads an empty list when nothing is stored', () => {
    expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
      status: 'ok',
      todos: [],
    });
  });

  it('saves { version: 1, todos } under "todos:v1"', () => {
    new LocalStorageTodoStorage(() => localStorage).save(todos);

    expect(JSON.parse(localStorage.getItem('todos:v1') ?? 'null')).toEqual({ version: 1, todos });
  });

  it('restores what was saved', () => {
    new LocalStorageTodoStorage(() => localStorage).save(todos);

    expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'ok', todos });
  });

  describe('when the stored data is corrupt', () => {
    it('reports unparseable JSON as corrupt', () => {
      localStorage.setItem('todos:v1', '{not json');

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it.each([
      ['null', null],
      ['a bare array of Todos', todos],
      ['todos that is not an array', { version: 1, todos: 'nope' }],
      ['a Todo without a title', { version: 1, todos: [{ id: 'a', completed: false }] }],
      [
        'a Todo with a numeric id',
        { version: 1, todos: [{ id: 1, title: 'x', completed: false }] },
      ],
      [
        'a non-boolean completed',
        { version: 1, todos: [{ id: 'a', title: 'x', completed: 'no' }] },
      ],
      ['a null Todo', { version: 1, todos: [null] }],
    ])('reports the wrong shape (%s) as corrupt', (_, value) => {
      localStorage.setItem('todos:v1', JSON.stringify(value));

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it.each([
      ['missing', { todos }],
      ['2', { version: 2, todos }],
      ['"1"', { version: '1', todos }],
    ])('reports a wrong version (%s) as corrupt', (_, value) => {
      localStorage.setItem('todos:v1', JSON.stringify(value));

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it('leaves the corrupt data untouched until the first save, which replaces it', () => {
      localStorage.setItem('todos:v1', '{not json');
      const storage = new LocalStorageTodoStorage(() => localStorage);

      storage.load();
      storage.load();
      expect(localStorage.getItem('todos:v1')).toBe('{not json');

      storage.save(todos);
      expect(storage.load()).toEqual({ status: 'ok', todos });
    });
  });

  describe('when localStorage is unavailable', () => {
    it.each([
      ['accessing localStorage throws', blocked],
      ['every Storage call throws', () => throwingStorage()],
      ['writes throw', () => throwingStorage({ readable: true })],
    ])('falls back to memory without throwing (%s)', (_, getStorage) => {
      const storage = new LocalStorageTodoStorage(getStorage);

      expect(storage.load()).toEqual({ status: 'ok', todos: [] });
      storage.save(todos);
      expect(storage.load()).toEqual({ status: 'ok', todos });
    });
  });
});

function blocked(): Storage {
  throw new DOMException('The operation is insecure.', 'SecurityError');
}

/** A Storage whose writes (and, unless readable, reads) throw, like a blocked or full localStorage. */
function throwingStorage({ readable = false } = {}): Storage {
  const fail = () => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
  };
  return {
    length: 0,
    key: () => null,
    getItem: readable ? () => null : fail,
    setItem: fail,
    removeItem: fail,
    clear: fail,
  };
}
