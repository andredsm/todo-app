import { Todo } from './todo';
import { TodoLoadResult, TodoStorage } from './todo-storage';

const KEY = 'todos:v1';

interface StoredTodos {
  readonly version: 1;
  readonly todos: readonly Todo[];
}

/** Production adapter: keeps Todos in localStorage as `{ version: 1, todos }` under `todos:v1`. */
export class LocalStorageTodoStorage implements TodoStorage {
  constructor(private readonly storage: Storage) {}

  load(): TodoLoadResult {
    const raw = this.storage.getItem(KEY);
    if (raw === null) return { status: 'ok', todos: [] };
    const stored = JSON.parse(raw) as StoredTodos;
    return { status: 'ok', todos: stored.todos };
  }

  save(todos: readonly Todo[]): void {
    const stored: StoredTodos = { version: 1, todos };
    this.storage.setItem(KEY, JSON.stringify(stored));
  }

  // Driven by the window `storage` event once the multi-tab ticket lands.
  onExternalChange(): () => void {
    return () => undefined;
  }
}
