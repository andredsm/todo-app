import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FILTERS, FILTER_DEFINITIONS } from './filter';
import { TodoStore } from './todo-store';

/** Footer under the Todo list: items-left count, Filter links and Clear completed. */
@Component({
  selector: 'app-todo-footer',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './todo-footer.html',
  styleUrl: './todo-footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoFooter {
  protected readonly store = inject(TodoStore);
  protected readonly filters = FILTERS.map((filter) => FILTER_DEFINITIONS[filter]);

  protected readonly itemsLeft = computed(() => {
    const count = this.store.activeCount();
    return `${count} ${count === 1 ? 'item' : 'items'} left`;
  });
}
