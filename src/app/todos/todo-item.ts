import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Todo } from './todo';
import { TodoStore } from './todo-store';

/** One row of the Todo list: completion checkbox, title, and delete button. */
@Component({
  selector: 'app-todo-item',
  templateUrl: './todo-item.html',
  styleUrl: './todo-item.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.completed]': 'todo().completed' },
})
export class TodoItem {
  readonly todo = input.required<Todo>();
  protected readonly store = inject(TodoStore);
}
