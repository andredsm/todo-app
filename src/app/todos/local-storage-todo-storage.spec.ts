import { LocalStorageTodoStorage } from './local-storage-todo-storage';
import { Todo } from './todo';

const todos: Todo[] = [
  {
    id: 'a',
    title: 'Plan the trip',
    completed: false,
    subtodos: [
      { id: 'a1', title: 'Book flights', completed: true },
      { id: 'a2', title: 'Book a hotel', completed: false },
    ],
  },
  { id: 'b', title: 'Pay rent', completed: true, subtodos: [] },
];

describe('LocalStorageTodoStorage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('loads an empty list when nothing is stored', () => {
    expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
      status: 'ok',
      todos: [],
    });
  });

  it('saves { version: 2, todos } under "todos:v2", with the Subtodos nested', () => {
    new LocalStorageTodoStorage(() => localStorage).save(todos);

    expect(JSON.parse(localStorage.getItem('todos:v2') ?? 'null')).toEqual({ version: 2, todos });
  });

  it('restores what was saved, Subtodos included', () => {
    new LocalStorageTodoStorage(() => localStorage).save(todos);

    expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'ok', todos });
  });

  describe('when only the old "todos:v1" list is stored', () => {
    const v1 = JSON.stringify({
      version: 1,
      todos: [
        { id: 'a', title: 'Walk the dog', completed: false },
        { id: 'b', title: 'Pay rent', completed: true },
      ],
    });

    it('loads the same Todos, each with no Subtodos', () => {
      localStorage.setItem('todos:v1', v1);

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
        status: 'ok',
        todos: [
          { id: 'a', title: 'Walk the dog', completed: false, subtodos: [] },
          { id: 'b', title: 'Pay rent', completed: true, subtodos: [] },
        ],
      });
    });

    it('writes "todos:v2" on the first save and leaves "todos:v1" byte-for-byte unchanged', () => {
      localStorage.setItem('todos:v1', v1);
      const storage = new LocalStorageTodoStorage(() => localStorage);

      storage.load();
      storage.save(todos);

      expect(JSON.parse(localStorage.getItem('todos:v2') ?? 'null')).toEqual({ version: 2, todos });
      expect(localStorage.getItem('todos:v1')).toBe(v1);
      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
        status: 'ok',
        todos,
      });
    });

    it('ignores "todos:v1" once "todos:v2" exists', () => {
      localStorage.setItem('todos:v1', v1);
      localStorage.setItem('todos:v2', JSON.stringify({ version: 2, todos }));

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
        status: 'ok',
        todos,
      });
    });

    it.each([
      ['unparseable JSON', '{not json'],
      ['a wrong version', JSON.stringify({ version: 2, todos: [] })],
      [
        'an untrimmed title',
        JSON.stringify({ version: 1, todos: [{ id: 'a', title: ' x', completed: false }] }),
      ],
    ])('reports a corrupt "todos:v1" (%s) as corrupt and leaves it in place', (_, raw) => {
      localStorage.setItem('todos:v1', raw);
      const storage = new LocalStorageTodoStorage(() => localStorage);

      expect(storage.load()).toEqual({ status: 'corrupt' });
      expect(localStorage.getItem('todos:v1')).toBe(raw);
      expect(localStorage.getItem('todos:v2')).toBeNull();
    });
  });

  describe('when the stored data is corrupt', () => {
    it('reports unparseable JSON as corrupt', () => {
      localStorage.setItem('todos:v2', '{not json');

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it.each([
      ['null', null],
      ['a bare array of Todos', todos],
      ['todos that is not an array', { version: 2, todos: 'nope' }],
      [
        'a Todo without a title',
        { version: 2, todos: [{ id: 'a', completed: false, subtodos: [] }] },
      ],
      [
        'a Todo with a numeric id',
        { version: 2, todos: [{ id: 1, title: 'x', completed: false, subtodos: [] }] },
      ],
      [
        'a non-boolean completed',
        { version: 2, todos: [{ id: 'a', title: 'x', completed: 'no', subtodos: [] }] },
      ],
      ['a null Todo', { version: 2, todos: [null] }],
      [
        'a blank title',
        { version: 2, todos: [{ id: 'a', title: '   ', completed: false, subtodos: [] }] },
      ],
      [
        'an empty title',
        { version: 2, todos: [{ id: 'a', title: '', completed: false, subtodos: [] }] },
      ],
      [
        'an untrimmed title',
        { version: 2, todos: [{ id: 'a', title: ' Buy milk ', completed: false, subtodos: [] }] },
      ],
      [
        'a Todo without subtodos',
        { version: 2, todos: [{ id: 'a', title: 'x', completed: false }] },
      ],
      [
        'subtodos that is not an array',
        { version: 2, todos: [{ id: 'a', title: 'x', completed: false, subtodos: 'nope' }] },
      ],
      [
        'an invalid Subtodo',
        withSubtodos([{ id: 'a1', title: ' Book flights', completed: false }]),
      ],
      ['a null Subtodo', withSubtodos([null])],
      [
        'a Subtodo with its own Subtodos',
        withSubtodos([
          {
            id: 'a1',
            title: 'Book flights',
            completed: false,
            subtodos: [{ id: 'a1x', title: 'Pick seats', completed: false }],
          },
        ]),
      ],
    ])('reports the wrong shape (%s) as corrupt', (_, value) => {
      localStorage.setItem('todos:v2', JSON.stringify(value));

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it.each([
      ['missing', { todos }],
      ['1', { version: 1, todos }],
      ['"2"', { version: '2', todos }],
    ])('reports a wrong version (%s) as corrupt', (_, value) => {
      localStorage.setItem('todos:v2', JSON.stringify(value));

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({ status: 'corrupt' });
    });

    it('leaves the corrupt data untouched until the first save, which replaces it', () => {
      localStorage.setItem('todos:v2', '{not json');
      const storage = new LocalStorageTodoStorage(() => localStorage);

      storage.load();
      storage.load();
      expect(localStorage.getItem('todos:v2')).toBe('{not json');

      storage.save(todos);
      expect(storage.load()).toEqual({ status: 'ok', todos });
    });
  });

  describe('onExternalChange', () => {
    it('calls back with the new Todos when another tab writes "todos:v2"', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent('todos:v2', JSON.stringify({ version: 2, todos }));

      expect(callback).toHaveBeenCalledExactlyOnceWith(todos);
    });

    it('ignores another tab writing the old "todos:v1"', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent(
        'todos:v1',
        JSON.stringify({ version: 1, todos: [{ id: 'a', title: 'x', completed: false }] }),
      );
      dispatchStorageEvent('todos:v1', null);

      expect(callback).not.toHaveBeenCalled();
    });

    it('ignores changes to other keys', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent('something-else', JSON.stringify({ version: 2, todos }));

      expect(callback).not.toHaveBeenCalled();
    });

    it('ignores changes to another storage area', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent('todos:v2', JSON.stringify({ version: 2, todos }), sessionStorage);

      expect(callback).not.toHaveBeenCalled();
    });

    it('stops calling back after unsubscribing', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      const unsubscribe = storage.onExternalChange(callback);

      unsubscribe();
      dispatchStorageEvent('todos:v2', JSON.stringify({ version: 2, todos }));

      expect(callback).not.toHaveBeenCalled();
    });

    it('calls back with an empty list when another tab removes the key or clears storage', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent('todos:v2', null);
      dispatchStorageEvent(null, null);

      expect(callback.mock.calls).toEqual([[[]], [[]]]);
    });

    it('ignores corrupt data written by another tab', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent('todos:v2', '{not json');

      expect(callback).not.toHaveBeenCalled();
    });

    it('ignores Todos with blank or untrimmed titles written by another tab', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      dispatchStorageEvent(
        'todos:v2',
        JSON.stringify({
          version: 2,
          todos: [{ id: 'a', title: ' ', completed: false, subtodos: [] }],
        }),
      );
      dispatchStorageEvent(
        'todos:v2',
        JSON.stringify({
          version: 2,
          todos: [{ id: 'a', title: ' x', completed: false, subtodos: [] }],
        }),
      );

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('when localStorage is unavailable', () => {
    it.each([
      ['accessing localStorage throws', blocked],
      ['every Storage call throws', () => throwingStorage()],
    ])('falls back to memory without throwing (%s)', (_, getStorage) => {
      const storage = new LocalStorageTodoStorage(getStorage);

      expect(storage.load()).toEqual({ status: 'ok', todos: [] });
      storage.save(todos);
      expect(storage.load()).toEqual({ status: 'ok', todos });
    });
  });

  describe('when writes throw (e.g. the quota is full)', () => {
    it('keeps the latest Todos readable without throwing', () => {
      const storage = new LocalStorageTodoStorage(() => throwingStorage({ readable: true }));

      expect(storage.load()).toEqual({ status: 'ok', todos: [] });
      storage.save(todos);
      expect(storage.load()).toEqual({ status: 'ok', todos });
    });

    it('writes to localStorage again on a later save once writing works', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);

      failNextWrite();
      storage.save([todos[0]]);
      storage.save(todos);

      expect(new LocalStorageTodoStorage(() => localStorage).load()).toEqual({
        status: 'ok',
        todos,
      });
    });

    it('still hears about changes from other tabs after a failed write', () => {
      const storage = new LocalStorageTodoStorage(() => localStorage);
      const callback = vi.fn();
      storage.onExternalChange(callback);

      failNextWrite();
      storage.save([todos[0]]);
      dispatchStorageEvent('todos:v2', JSON.stringify({ version: 2, todos }));

      expect(callback).toHaveBeenCalledExactlyOnceWith(todos);
    });
  });
});

/** A `todos:v2` value with one Todo carrying the given Subtodos. */
function withSubtodos(subtodos: unknown[]): unknown {
  return { version: 2, todos: [{ id: 'a', title: 'Plan the trip', completed: false, subtodos }] };
}

/** What the browser fires in this tab when another tab changes the given Storage. */
function dispatchStorageEvent(
  key: string | null,
  newValue: string | null,
  storageArea: Storage = localStorage,
): void {
  window.dispatchEvent(new StorageEvent('storage', { key, newValue, storageArea }));
}

function blocked(): Storage {
  throw new DOMException('The operation is insecure.', 'SecurityError');
}

/** Makes the next localStorage write throw, like a momentarily full quota. */
function failNextWrite(): void {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
  });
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
