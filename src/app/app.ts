import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TodoFooter } from './todos/todo-footer';
import { TodoList } from './todos/todo-list';
import { TodoStore } from './todos/todo-store';

/** The app shell: heading, new-Todo field, mark-all, the Todo list and its footer. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TodoList, TodoFooter],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(TodoStore);
  private readonly newTodo = viewChild.required<ElementRef<HTMLInputElement>>('newTodo');

  constructor() {
    afterNextRender(() => this.newTodo().nativeElement.focus());
  }

  protected addTodo(input: HTMLInputElement): void {
    this.store.add(input.value);
    input.value = '';
  }
}
