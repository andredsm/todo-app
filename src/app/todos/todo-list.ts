import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FILTER_DEFINITIONS } from './filter';
import { keepHeldRows, withHeld } from './keep-held-rows';
import { injectRouteFilter } from './route-filter';
import { Todo, TodoId } from './todo';
import { TodoItem } from './todo-item';
import { TodoStore } from './todo-store';

/**
 * The top-level Todos shown under the current Filter, one TodoItem each, or the Filter's empty message
 * when Todos exist but none match. Also owns the edit-conflict policy: a row with input in
 * progress (an edit draft, here or in a Subtodo, or an open "add subtodo" field) stays on screen
 * even if another tab deletes its Todo or moves it out of the Filter.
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

  /** The ids of the Todos whose TodoItem has input in progress (see TodoItem.heldChange). */
  private readonly heldIds = signal<ReadonlySet<TodoId>>(new Set());

  /**
   * The rows to show: the visible Todos, plus any held row whose Todo left them (e.g. another tab
   * deleted it, or it no longer matches the Filter), kept at its last position so its input stays
   * open. Saving a draft for a deleted Todo is then discarded by the store.
   */
  protected readonly rows = linkedSignal<
    { todos: readonly Todo[]; heldIds: ReadonlySet<TodoId> },
    readonly Todo[]
  >({
    source: () => ({ todos: this.visibleTodos(), heldIds: this.heldIds() }),
    computation: ({ todos, heldIds }, previous) =>
      keepHeldRows(todos, heldIds, previous?.value ?? []),
  });

  protected setHeld(id: TodoId, held: boolean): void {
    this.heldIds.update((ids) => withHeld(ids, id, held));
  }
}
