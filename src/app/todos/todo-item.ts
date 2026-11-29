import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Todo } from './todo';
import { TodoRow } from './todo-row';
import { TodoStore } from './todo-store';

/**
 * A top-level Todo in the list: its row (with the progress summary when it is a Parent Todo, and
 * the "add subtodo" button), the "add subtodo" field
 * while open, and its Subtodos as a nested list. Whether the field is open is local UI state;
 * new Subtodos go through TodoStore.addSubtodo.
 */
@Component({
  selector: 'app-todo-item',
  imports: [TodoRow],
  templateUrl: './todo-item.html',
  styleUrl: './todo-item.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoItem {
  readonly todo = input.required<Todo>();
  /** Forwards the Todo row's edit mode, so the list can keep the row while it is edited. */
  readonly editingChange = output<boolean>();
  private readonly store = inject(TodoStore);
  private readonly injector = inject(Injector);

  /** How many of the Todo's Subtodos are Completed, for the progress summary ("x/y"). */
  protected readonly completedCount = computed(
    () => this.todo().subtodos.filter((subtodo) => subtodo.completed).length,
  );

  /** Whether the "add subtodo" field is open. */
  protected readonly adding = signal(false);
  private readonly subtodoField = viewChild<ElementRef<HTMLInputElement>>('subtodoField');
  private readonly addSubtodoButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('addSubtodoButton');

  constructor() {
    // Focus the field when it opens; it keeps focus while Subtodos are added.
    afterRenderEffect(() => this.subtodoField()?.nativeElement.focus());
  }

  protected openField(): void {
    this.adding.set(true);
    this.subtodoField()?.nativeElement.focus();
  }

  /** Adds the typed Subtodo (the store ignores blank titles) and clears the field for the next. */
  protected addSubtodo(field: HTMLInputElement): void {
    this.store.addSubtodo(this.todo().id, field.value);
    field.value = '';
  }

  /** Closes the field, dropping its text, and returns focus to the "add subtodo" button. */
  protected closeField(): void {
    this.adding.set(false);
    afterNextRender(() => this.addSubtodoButton().nativeElement.focus(), {
      injector: this.injector,
    });
  }
}
