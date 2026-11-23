import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TodoStore } from './todo-store';

/** Footer under the Todo list: items-left count and Clear completed (Filters come later). */
@Component({
  selector: 'app-todo-footer',
  templateUrl: './todo-footer.html',
  styleUrl: './todo-footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoFooter {
  protected readonly store = inject(TodoStore);

  protected readonly itemsLeft = computed(() => {
    const count = this.store.activeCount();
    return `${count} ${count === 1 ? 'item' : 'items'} left`;
  });
}
