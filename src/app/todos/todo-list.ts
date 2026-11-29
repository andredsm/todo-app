import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FILTER_DEFINITIONS } from './filter';
import { heldRows } from './keep-held-rows';
import { injectRouteFilter } from './route-filter';
import { TodoStore } from './todo-store';
import { TodoWithSubtodos } from './todo-with-subtodos';

/**
 * The top-level Todos shown under the current Filter, one TodoWithSubtodos each, or the Filter's
 * empty message when Todos exist but none match. Also owns the edit-conflict policy: a row with input in
 * progress (an edit draft, here or in a Subtodo, or an open "add subtodo" field) stays on screen
 * even if another tab deletes its Todo or moves it out of the Filter.
 */
@Component({
  selector: 'app-todo-list',
  imports: [TodoWithSubtodos],
  templateUrl: './todo-list.html',
  styleUrl: './todo-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoList {
  protected readonly store = inject(TodoStore);
  private readonly filter = injectRouteFilter();

  /** Shown when Todos exist but none match the current Filter. */
  protected readonly emptyMessage = computed(() => FILTER_DEFINITIONS[this.filter()].emptyMessage);

  /**
   * The rows to show: the Todos under the current Filter, plus any held row whose Todo left them
   * (e.g. another tab deleted it, or it no longer matches the Filter), kept at its last position so
   * its input stays open. Saving a draft for a deleted Todo is then discarded by the store.
   * A row is held while its TodoWithSubtodos reports input in progress (see its `heldChange`).
   */
  protected readonly held = heldRows(() => this.store.filtered(this.filter()));
}
