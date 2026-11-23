import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Todo } from './todos/todo';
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

  /** The id of the Todo whose row is in edit mode, if any. */
  private readonly editingId = signal<string | null>(null);

  /**
   * The rows to show: the visible Todos, plus the row being edited if its Todo left them
   * (e.g. another tab deleted it), kept at its last position so the draft stays open.
   * Saving a draft for a deleted Todo is then discarded by the store.
   */
  protected readonly rows = linkedSignal<
    { todos: readonly Todo[]; editingId: string | null },
    readonly Todo[]
  >({
    source: () => ({ todos: this.visibleTodos(), editingId: this.editingId() }),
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
