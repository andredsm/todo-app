import { Injectable, inject, signal } from '@angular/core';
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

  /** Appends a new Active Todo. Blank or whitespace-only titles are ignored. */
  add(title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    this.commit([...this.state(), { id: crypto.randomUUID(), title: trimmed, completed: false }]);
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
