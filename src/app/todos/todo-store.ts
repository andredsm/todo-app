import { Injectable, computed, inject, signal } from '@angular/core';
import { Filter, matchesFilter } from './filter';
import { Todo } from './todo';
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

  /** How many Todos are still Active. */
  readonly activeCount = computed(() => this.state().filter((todo) => !todo.completed).length);

  /** The Todos shown under a Filter, in the order they were added. Reactive when read in a signal context. */
  filtered(filter: Filter): readonly Todo[] {
    return this.state().filter((todo) => matchesFilter(todo, filter));
  }

  /** Appends a new Active Todo. Blank or whitespace-only titles are ignored. */
  add(title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    this.commit([...this.state(), { id: crypto.randomUUID(), title: trimmed, completed: false }]);
  }

  /** Flips a Todo between Active and Completed. */
  toggle(id: string): void {
    this.commit(
      this.state().map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)),
    );
  }

  /** Removes a Todo. */
  delete(id: string): void {
    this.commit(this.state().filter((todo) => todo.id !== id));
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
