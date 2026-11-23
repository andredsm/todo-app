import { Todo } from './todo';
import { TodoLoadResult, TodoStorage } from './todo-storage';

/** Keeps Todos in memory. Used as the localStorage fallback and as the test double. */
export class InMemoryTodoStorage implements TodoStorage {
  private todos: readonly Todo[] | 'corrupt';
  private readonly listeners = new Set<(todos: readonly Todo[]) => void>();

  constructor(initial: readonly Todo[] = []) {
    this.todos = [...initial];
  }

  /** A storage whose data is unreadable: `load()` reports corrupt until the first `save`. */
  static withCorruptData(): InMemoryTodoStorage {
    const storage = new InMemoryTodoStorage();
    storage.todos = 'corrupt';
    return storage;
  }

  load(): TodoLoadResult {
    return this.todos === 'corrupt' ? { status: 'corrupt' } : { status: 'ok', todos: this.todos };
  }

  save(todos: readonly Todo[]): void {
    this.todos = [...todos];
  }

  /** No other tab can change in-memory data, so callbacks only fire on `simulateExternalChange`. */
  onExternalChange(callback: (todos: readonly Todo[]) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /** Test hook: behaves as if another tab saved `todos`, notifying `onExternalChange` callbacks. */
  simulateExternalChange(todos: readonly Todo[]): void {
    this.todos = [...todos];
    for (const listener of this.listeners) listener(this.todos);
  }
}
