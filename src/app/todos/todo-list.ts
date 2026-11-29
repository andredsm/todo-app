import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FILTER_DEFINITIONS } from './filter';
import { injectRouteFilter } from './route-filter';
import { Todo, TodoId } from './todo';
import { TodoItem } from './todo-item';
import { TodoStore } from './todo-store';

/**
 * The top-level Todos shown under the current Filter, one TodoItem each, or the Filter's empty message
 * when Todos exist but none match. Also owns the edit-conflict policy: a row being edited
 * stays on screen even if another tab deletes its Todo or moves it out of the Filter.
 */
@Component({
  selector: 'app-todo-list',
  imports: [TodoItem],
  templateUrl: './todo-list.html',
  styleUrl: './todo-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoList {
  protected readonly store = inject(TodoStore);
  private readonly filter = injectRouteFilter();

  /** The Todos shown under the current Filter. */
  private readonly visibleTodos = computed(() => this.store.filtered(this.filter()));
  /** Shown when Todos exist but none match the current Filter. */
  protected readonly emptyMessage = computed(() => FILTER_DEFINITIONS[this.filter()].emptyMessage);

  /** The id of the Todo whose row is in edit mode, if any. */
  private readonly editingId = signal<TodoId | null>(null);

  /**
   * The rows to show: the visible Todos, plus the row being edited if its Todo left them
   * (e.g. another tab deleted it), kept at its last position so the draft stays open.
   * Saving a draft for a deleted Todo is then discarded by the store.
   */
  protected readonly rows = linkedSignal<
    { todos: readonly Todo[]; editingId: TodoId | null },
    readonly Todo[]
  >({
    source: () => ({ todos: this.visibleTodos(), editingId: this.editingId() }),
    computation: ({ todos, editingId }, previous) =>
      keepEditedRow(todos, editingId, previous?.value ?? []),
  });

  protected setEditing(id: TodoId, editing: boolean): void {
    if (editing) this.editingId.set(id);
    else if (this.editingId() === id) this.editingId.set(null);
  }
}

function keepEditedRow(
  todos: readonly Todo[],
  editingId: TodoId | null,
  previousRows: readonly Todo[],
): readonly Todo[] {
  if (editingId === null || todos.some((todo) => todo.id === editingId)) return todos;
  const index = previousRows.findIndex((todo) => todo.id === editingId);
  if (index === -1) return todos;
  return [...todos.slice(0, index), previousRows[index], ...todos.slice(index)];
}
