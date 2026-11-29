import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { TodoFields } from './todo';
import { TodoStore } from './todo-store';

/**
 * One row of the Todo list, for a Todo or a Subtodo: completion checkbox, title, projected
 * extra controls, edit and delete buttons, or the edit field while editing. Edit mode and the draft title are local UI state; changes go
 * through TodoStore commands.
 */
@Component({
  selector: 'app-todo-row',
  templateUrl: './todo-row.html',
  styleUrl: './todo-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.completed]': 'todo().completed' },
})
export class TodoRow {
  readonly todo = input.required<TodoFields>();
  protected readonly store = inject(TodoStore);
  private readonly injector = inject(Injector);

  /** Whether the row is in edit mode; the list watches it to keep this row while it is edited. */
  readonly editing = model(false);
  /** The title being typed. Kept separately from `todo` so a list refresh doesn't overwrite it. */
  protected readonly draft = signal('');
  private readonly editField = viewChild<ElementRef<HTMLInputElement>>('editField');
  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editButton');

  constructor() {
    afterRenderEffect(() => this.editField()?.nativeElement.focus());
  }

  protected startEditing(): void {
    this.draft.set(this.todo().title);
    this.editing.set(true);
  }

  /** Renames through the store; a blank draft deletes the Todo. */
  protected save({ restoreFocus = false } = {}): void {
    if (!this.editing()) return;
    this.stopEditing(restoreFocus);
    this.store.rename(this.todo().id, this.draft());
  }

  protected cancel(): void {
    this.stopEditing(true);
  }

  // Leaving edit mode removes the focused field, which fires a blur; `editing` is
  // already false by then, so that blur does not save a second time.
  private stopEditing(restoreFocus: boolean): void {
    this.editing.set(false);
    if (restoreFocus) {
      afterNextRender(() => this.editButton()?.nativeElement.focus(), {
        injector: this.injector,
      });
    }
  }
}
