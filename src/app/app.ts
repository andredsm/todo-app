import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TodoFooter } from './todos/todo-footer';
import { TodoItem } from './todos/todo-item';
import { injectRouteFilter } from './todos/route-filter';
import { TodoStore } from './todos/todo-store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TodoItem, TodoFooter],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(TodoStore);
  private readonly filter = injectRouteFilter();
  /** The Todos shown under the current Filter. */
  protected readonly visibleTodos = computed(() => this.store.filtered(this.filter()));
  /** Shown when Todos exist but none match the current Filter. */
  protected readonly emptyMessage = computed(() =>
    this.filter() === 'completed' ? 'No completed todos.' : 'No active todos.',
  );
  private readonly newTodo = viewChild.required<ElementRef<HTMLInputElement>>('newTodo');

  constructor() {
    afterNextRender(() => this.newTodo().nativeElement.focus());
  }

  protected addTodo(input: HTMLInputElement): void {
    this.store.add(input.value);
    input.value = '';
  }
}
