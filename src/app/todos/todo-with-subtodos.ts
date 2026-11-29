import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { heldRows } from './keep-held-rows';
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
  selector: 'app-todo-with-subtodos',
  imports: [TodoRow],
  templateUrl: './todo-with-subtodos.html',
  styleUrl: './todo-with-subtodos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoWithSubtodos {
  readonly todo = input.required<Todo>();
  /**
   * Whether this Todo has input in progress: its own row or one of its Subtodos is being edited,
   * or its "add subtodo" field is open.
   * The list keeps a held Todo on screen when a refresh would remove it (see heldRows).
   */
  readonly heldChange = output<boolean>();
  private readonly store = inject(TodoStore);
  private readonly injector = inject(Injector);

  /** How many of the Todo's Subtodos are Completed, for the progress summary ("x/y"). */
  protected readonly completedCount = computed(
    () => this.todo().subtodos.filter((subtodo) => subtodo.completed).length,
  );

  /** Whether the Todo's own row is in edit mode. */
  protected readonly editing = signal(false);
  /**
   * The Subtodo rows to show: the Todo's Subtodos, plus a Subtodo being edited (held) that another
   * tab deleted, kept at its last position so its draft stays open (saving it is then discarded).
   */
  protected readonly subtodoRows = heldRows(() => this.todo().subtodos);

  /** False once another tab deletes the Todo; the list may still show it while it is held. */
  private readonly exists = computed(() => this.store.has(this.todo().id));

  /**
   * Whether the "add subtodo" field is open. It stays open, keeping its text, across refreshes
   * while the Todo exists (even if it left the Filter, as it is held), and closes, dropping
   * its text, when another tab deletes the Todo: there is nothing left to add to.
   */
  protected readonly adding = linkedSignal<boolean, boolean>({
    source: this.exists,
    computation: (exists, previous) => exists && (previous?.value ?? false),
  });

  private readonly held = computed(
    () => this.editing() || this.subtodoRows.anyHeld() || this.adding(),
  );
  private readonly subtodoField = viewChild<ElementRef<HTMLInputElement>>('subtodoField');
  private readonly addSubtodoButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('addSubtodoButton');

  constructor() {
    effect(() => this.heldChange.emit(this.held()));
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
