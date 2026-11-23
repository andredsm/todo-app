import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Todo } from './todos/todo';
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

  /** The id of the Todo whose row is in edit mode, if any. */
  private readonly editingId = signal<string | null>(null);

  /**
   * The rows to show: the store's Todos, plus the row being edited if another tab deleted its
   * Todo, kept at its last position so the draft stays open (saving it is then discarded).
   */
  protected readonly rows = linkedSignal<
    { todos: readonly Todo[]; editingId: string | null },
    readonly Todo[]
  >({
    source: () => ({ todos: this.store.todos(), editingId: this.editingId() }),
    computation: ({ todos, editingId }, previous) =>
      keepEditedRow(todos, editingId, previous?.value ?? []),
  });

  constructor() {
    afterNextRender(() => this.newTodo().nativeElement.focus());
  }

  protected addTodo(input: HTMLInputElement): void {
    this.store.add(input.value);
    input.value = '';
  }

  protected setEditing(id: string, editing: boolean): void {
    if (editing) this.editingId.set(id);
    else if (this.editingId() === id) this.editingId.set(null);
  }
}

function keepEditedRow(
  todos: readonly Todo[],
  editingId: string | null,
  previousRows: readonly Todo[],
): readonly Todo[] {
  if (editingId === null || todos.some((todo) => todo.id === editingId)) return todos;
  const index = previousRows.findIndex((todo) => todo.id === editingId);
  if (index === -1) return todos;
  return [...todos.slice(0, index), previousRows[index], ...todos.slice(index)];
}
