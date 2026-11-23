import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TodoStore } from './todo-store';

/** Footer under the Todo list: items-left count and Filter links (Clear completed comes later). */
@Component({
  selector: 'app-todo-footer',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './todo-footer.html',
  styleUrl: './todo-footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoFooter {
  private readonly store = inject(TodoStore);

  protected readonly itemsLeft = computed(() => {
    const count = this.store.activeCount();
    return `${count} ${count === 1 ? 'item' : 'items'} left`;
  });
}
