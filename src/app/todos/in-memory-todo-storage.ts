import { Todo } from './todo';
import { TodoLoadResult, TodoStorage } from './todo-storage';

/** Keeps Todos in memory. Used as the localStorage fallback and as the test double. */
export class InMemoryTodoStorage implements TodoStorage {
  private todos: readonly Todo[];

  constructor(initial: readonly Todo[] = []) {
    this.todos = [...initial];
  }

  load(): TodoLoadResult {
    return { status: 'ok', todos: this.todos };
  }

  save(todos: readonly Todo[]): void {
    this.todos = [...todos];
  }

  // No other tab can change in-memory data; the multi-tab ticket adds a way to simulate it.
  onExternalChange(): () => void {
    return () => undefined;
  }
}
