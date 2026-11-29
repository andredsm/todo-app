import { InjectionToken } from '@angular/core';
import { Todo } from './todo';

/** What `TodoStorage.load()` found: the stored Todos, or a report that the stored data is unreadable. */
export type TodoLoadResult =
  { readonly status: 'ok'; readonly todos: readonly Todo[] } | { readonly status: 'corrupt' };

/**
 * The narrow port through which TodoStore persists Todos. Adapters: LocalStorageTodoStorage
 * (production) and InMemoryTodoStorage (fallback and test double). A backend can replace them later.
 */
export interface TodoStorage {
  /** Reads the stored Todos. */
  load(): TodoLoadResult;
  /** Persists the full list, replacing what was stored. */
  save(todos: readonly Todo[]): void;
  /** Notifies when another tab changed the stored Todos. Returns an unsubscribe function. */
  onExternalChange(callback: (todos: readonly Todo[]) => void): () => void;
}

export const TODO_STORAGE = new InjectionToken<TodoStorage>('TodoStorage');
