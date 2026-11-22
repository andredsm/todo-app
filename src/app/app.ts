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
import { TodoItem } from './todos/todo-item';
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
  private readonly newTodo = viewChild.required<ElementRef<HTMLInputElement>>('newTodo');

  constructor() {
    afterNextRender(() => this.newTodo().nativeElement.focus());
  }

  protected addTodo(input: HTMLInputElement): void {
    this.store.add(input.value);
    input.value = '';
  }
}
