import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { FILTER_DEFINITIONS, Filter } from './filter';
import { Todo, TodoId, newTodoId } from './todo';
import { TODO_STORAGE } from './todo-storage';

/**
 * Owns the list of Todos. Components read its signals and call its commands;
 * they never touch storage directly. Every command persists through the TodoStorage port.
 */
@Injectable({ providedIn: 'root' })
export class TodoStore {
  private readonly storage = inject(TODO_STORAGE);
  private readonly state = signal<readonly Todo[]>(this.initialTodos());

  /** All Todos, in the order they were added. */
  readonly todos = this.state.asReadonly();

  constructor() {
    // Another tab changed the stored Todos: last write wins, so take its list as-is.
    const unsubscribe = this.storage.onExternalChange((todos) => this.state.set(todos));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  /** True when there is at least one Todo. */
  readonly hasTodos = computed(() => this.state().length > 0);

  /** How many Todos are still Active. */
  readonly activeCount = computed(() => this.state().filter((todo) => !todo.completed).length);

  /** How many Todos are Completed. */
  readonly completedCount = computed(() => this.state().length - this.activeCount());

  /** True when there is at least one Todo and every Todo is Completed. */
  readonly allCompleted = computed(
    () => this.hasTodos() && this.state().every((todo) => todo.completed),
  );

  /** The Todos shown under a Filter, in the order they were added. Reactive when read in a signal context. */
  filtered(filter: Filter): readonly Todo[] {
    return this.state().filter(FILTER_DEFINITIONS[filter].matches);
  }

  /** Appends a new Active Todo. Blank or whitespace-only titles are ignored. */
  add(title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    this.commit([
      ...this.state(),
      { id: newTodoId(), title: trimmed, completed: false, subtodos: [] },
    ]);
  }

  /**
   * Appends a new Active Subtodo to the Todo `parentId`. Blank or whitespace-only titles are
   * ignored, as is a parent that no longer exists.
   */
  addSubtodo(parentId: TodoId, title: string): void {
    const trimmed = title.trim();
    if (!trimmed || !this.state().some((todo) => todo.id === parentId)) return;
    const subtodo = { id: newTodoId(), title: trimmed, completed: false };
    this.commit(
      this.state().map((todo) =>
        todo.id === parentId ? { ...todo, subtodos: [...todo.subtodos, subtodo] } : todo,
      ),
    );
  }

  /**
   * Sets a Todo's title, trimmed. A blank title deletes the Todo instead.
   * Unknown ids are ignored, so a draft for a Todo deleted elsewhere is discarded.
   */
  rename(id: TodoId, title: string): void {
    if (!this.state().some((todo) => todo.id === id)) return;
    const trimmed = title.trim();
    if (!trimmed) {
      this.delete(id);
      return;
    }
    this.commit(this.state().map((todo) => (todo.id === id ? { ...todo, title: trimmed } : todo)));
  }

  /** Flips a Todo between Active and Completed. */
  toggle(id: TodoId): void {
    this.commit(
      this.state().map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)),
    );
  }

  /** If every Todo is Completed, makes them all Active; otherwise completes them all. */
  toggleAll(): void {
    const completed = !this.allCompleted();
    this.commit(this.state().map((todo) => ({ ...todo, completed })));
  }

  /** Removes a Todo. */
  delete(id: TodoId): void {
    this.commit(this.state().filter((todo) => todo.id !== id));
  }

  /** Removes every Completed Todo. */
  clearCompleted(): void {
    this.commit(this.state().filter((todo) => !todo.completed));
  }

  private commit(todos: readonly Todo[]): void {
    this.state.set(todos);
    this.storage.save(todos);
  }

  private initialTodos(): readonly Todo[] {
    const result = this.storage.load();
    return result.status === 'ok' ? result.todos : [];
  }
}
