import { InMemoryTodoStorage } from './in-memory-todo-storage';
import { Todo } from './todo';
import { TodoLoadResult, TodoStorage } from './todo-storage';

const KEY = 'todos:v1';

interface StoredTodos {
  readonly version: 1;
  readonly todos: readonly Todo[];
}

/**
 * Production adapter: keeps Todos in localStorage as `{ version: 1, todos }` under `todos:v1`.
 *
 * If localStorage cannot be used (getting it, reading or writing throws, e.g. blocked storage,
 * private mode or a full quota), it silently switches to memory for the rest of the session.
 */
export class LocalStorageTodoStorage implements TodoStorage {
  private fallback: InMemoryTodoStorage | null = null;

  /** `getStorage` is called on every access, so that even touching `window.localStorage` is guarded. */
  constructor(private readonly getStorage: () => Storage) {}

  /** Reports unparseable, wrong-shape or wrong-version data as corrupt and leaves it in place. */
  load(): TodoLoadResult {
    if (this.fallback) return this.fallback.load();
    let raw: string | null;
    try {
      raw = this.getStorage().getItem(KEY);
    } catch {
      return this.fallBackToMemory().load();
    }
    if (raw === null) return { status: 'ok', todos: [] };
    const stored = parse(raw);
    return isStoredTodos(stored) ? { status: 'ok', todos: stored.todos } : { status: 'corrupt' };
  }

  save(todos: readonly Todo[]): void {
    if (this.fallback) return this.fallback.save(todos);
    const stored: StoredTodos = { version: 1, todos };
    try {
      this.getStorage().setItem(KEY, JSON.stringify(stored));
    } catch {
      this.fallBackToMemory().save(todos);
    }
  }

  /**
   * Driven by the window `storage` event, which fires when another tab writes this storage.
   * Removing the key or clearing storage reports an empty list; corrupt data is ignored.
   * Once in the memory fallback, this tab no longer shares data, so events are ignored.
   */
  onExternalChange(callback: (todos: readonly Todo[]) => void): () => void {
    const listener = (event: StorageEvent) => {
      if (this.fallback || !this.isOwnStorage(event.storageArea)) return;
      if (event.key === null) return callback([]);
      if (event.key !== KEY) return;
      if (event.newValue === null) return callback([]);
      const stored = parse(event.newValue);
      if (isStoredTodos(stored)) callback(stored.todos);
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }

  private isOwnStorage(area: Storage | null): boolean {
    try {
      return area === this.getStorage();
    } catch {
      return false;
    }
  }

  private fallBackToMemory(): InMemoryTodoStorage {
    this.fallback ??= new InMemoryTodoStorage();
    return this.fallback;
  }
}

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function isStoredTodos(value: unknown): value is StoredTodos {
  return (
    isRecord(value) &&
    value['version'] === 1 &&
    Array.isArray(value['todos']) &&
    value['todos'].every(isTodo)
  );
}

function isTodo(value: unknown): value is Todo {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    isValidTitle(value['title']) &&
    typeof value['completed'] === 'boolean'
  );
}

/** Titles are always stored trimmed and non-empty (see `Todo`); anything else was not written by this app. */
function isValidTitle(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && value === value.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
