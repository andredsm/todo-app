import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { FILTER_DEFINITIONS, Filter } from './filter';
import { Subtodo, Todo, TodoId, newTodoId } from './todo';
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
    // Another tab changed the stored Todos: last write wins, so take its list (made consistent).
    const unsubscribe = this.storage.onExternalChange((todos) => this.state.set(consistent(todos)));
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

  /** True when a top-level Todo `id` exists. Reactive when read in a signal context. */
  has(id: TodoId): boolean {
    return this.state().some((todo) => todo.id === id);
  }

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
   * ignored, as is a parent that no longer exists. A Completed parent becomes Active again.
   */
  addSubtodo(parentId: TodoId, title: string): void {
    const trimmed = title.trim();
    if (!trimmed || !this.has(parentId)) return;
    const subtodo = { id: newTodoId(), title: trimmed, completed: false };
    this.commit(
      this.state().map((todo) =>
        todo.id === parentId ? withSubtodos(todo, [...todo.subtodos, subtodo]) : todo,
      ),
    );
  }

  /**
   * Sets a Todo's or Subtodo's title, trimmed. A blank title deletes it instead.
   * Unknown ids are ignored, so a draft for a Todo or Subtodo deleted elsewhere is discarded.
   */
  rename(id: TodoId, title: string): void {
    const todos = this.state();
    const parent = parentOf(todos, id);
    if (!parent && !this.has(id)) return;
    const trimmed = title.trim();
    if (!trimmed) {
      this.delete(id);
      return;
    }
    this.commit(
      todos.map((todo) => {
        if (todo.id === id) return { ...todo, title: trimmed };
        if (todo !== parent) return todo;
        return withSubtodoUpdated(todo, id, (subtodo) => ({ ...subtodo, title: trimmed }));
      }),
    );
  }

  /** Flips a Todo or Subtodo between Active and Completed. */
  toggle(id: TodoId): void {
    const todos = this.state();
    const parent = parentOf(todos, id);
    this.commit(
      todos.map((todo) => {
        if (todo.id === id) return withCompleted(todo, !todo.completed);
        if (todo !== parent) return todo;
        return withSubtodoUpdated(todo, id, (subtodo) => ({
          ...subtodo,
          completed: !subtodo.completed,
        }));
      }),
    );
  }

  /**
   * If every Todo is Completed, makes them all Active; otherwise completes them all.
   * Each Todo's Subtodos follow it.
   */
  toggleAll(): void {
    const completed = !this.allCompleted();
    this.commit(this.state().map((todo) => withCompleted(todo, completed)));
  }

  /**
   * Removes a Todo, with all its Subtodos, or removes a Subtodo from its parent. A parent left with
   * only Completed Subtodos becomes Completed; one left with none keeps its state.
   */
  delete(id: TodoId): void {
    const todos = this.state();
    const parent = parentOf(todos, id);
    if (!parent) {
      this.commit(todos.filter((todo) => todo.id !== id));
      return;
    }
    const subtodos = parent.subtodos.filter((subtodo) => subtodo.id !== id);
    this.commit(todos.map((todo) => (todo === parent ? withSubtodos(todo, subtodos) : todo)));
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
    return result.status === 'ok' ? consistent(result.todos) : [];
  }
}

/** The top-level Todo that has the Subtodo `id`, if any. */
function parentOf(todos: readonly Todo[], id: TodoId): Todo | undefined {
  return todos.find((todo) => todo.subtodos.some((subtodo) => subtodo.id === id));
}

/*
 * The completion invariant (ADR 0004): a Parent Todo is Completed exactly when all its Subtodos are.
 * Every change to a Todo's Subtodos (adding, removing, renaming or toggling one) and every change to
 * a top-level Todo's state builds the new Todo through `withSubtodos` or `withCompleted`, and data
 * from storage passes through `consistent`, so the invariant is enforced here and nowhere else. Other
 * changes (a top-level title, adding or removing a whole Todo) leave every Todo's state as it is.
 */

/**
 * `todos` with each Parent Todo's state derived from its Subtodos. Stored data may contradict the
 * invariant (written by hand, or by an older tab); the screen must never show that contradiction.
 */
function consistent(todos: readonly Todo[]): readonly Todo[] {
  return todos.map((todo) => withSubtodos(todo, todo.subtodos));
}

/** `todo` with its Subtodo `id` replaced by `update(subtodo)`, its state derived as in `withSubtodos`. */
function withSubtodoUpdated(todo: Todo, id: TodoId, update: (subtodo: Subtodo) => Subtodo): Todo {
  return withSubtodos(
    todo,
    todo.subtodos.map((subtodo) => (subtodo.id === id ? update(subtodo) : subtodo)),
  );
}

/**
 * `todo` with its Subtodos replaced by `subtodos`, its state derived from theirs. With no Subtodos
 * left it keeps its current state.
 */
function withSubtodos(todo: Todo, subtodos: readonly Subtodo[]): Todo {
  if (subtodos.length === 0) return { ...todo, subtodos };
  return { ...todo, subtodos, completed: subtodos.every((subtodo) => subtodo.completed) };
}

/** `todo` set to Completed or Active, together with all its Subtodos. */
function withCompleted(todo: Todo, completed: boolean): Todo {
  return {
    ...todo,
    completed,
    subtodos: todo.subtodos.map((subtodo) => ({ ...subtodo, completed })),
  };
}
