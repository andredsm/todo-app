import { Signal, computed, linkedSignal, signal } from '@angular/core';
import { TodoFields, TodoId } from './todo';

/*
 * The edit-conflict policy for a list of rows. A row is "held" while the user has input open in it
 * (an edit draft, an open "add subtodo" field). A held row stays on screen even when a refresh
 * would remove it (another tab deleted it, or it no longer matches the Filter), so the user's input
 * is never taken away from under them.
 */

/** A list of rows that keeps its held rows on screen (see above). */
export interface HeldRows<T extends TodoFields> {
  /** The rows to show: the source rows, plus every held row that left them, at its last position. */
  readonly rows: Signal<readonly T[]>;
  /** True while at least one row is held. */
  readonly anyHeld: Signal<boolean>;
  /** Marks the row `id` as held, or releases it. */
  setHeld(id: TodoId, held: boolean): void;
}

/** Creates the held-rows state for the rows read from `source`. */
export function heldRows<T extends TodoFields>(source: () => readonly T[]): HeldRows<T> {
  const heldIds = signal<ReadonlySet<TodoId>>(new Set());
  const rows = linkedSignal<{ rows: readonly T[]; heldIds: ReadonlySet<TodoId> }, readonly T[]>({
    source: () => ({ rows: source(), heldIds: heldIds() }),
    computation: ({ rows, heldIds }, previous) =>
      keepHeldRows(rows, heldIds, previous?.value ?? []),
  });
  return {
    rows: rows.asReadonly(),
    anyHeld: computed(() => heldIds().size > 0),
    setHeld: (id, held) => heldIds.update((ids) => withIdPresent(ids, id, held)),
  };
}

/** `rows`, plus every row in `heldIds` that has left them, put back at its position in `previousRows`. */
function keepHeldRows<T extends TodoFields>(
  rows: readonly T[],
  heldIds: ReadonlySet<TodoId>,
  previousRows: readonly T[],
): readonly T[] {
  if (heldIds.size === 0) return rows;
  const shown = new Set(rows.map((row) => row.id));
  const result = [...rows];
  previousRows.forEach((row, index) => {
    if (heldIds.has(row.id) && !shown.has(row.id)) result.splice(index, 0, row);
  });
  return result;
}

/** `ids` with `id` added when `present`, or removed when not; the same set if nothing changes. */
function withIdPresent(
  ids: ReadonlySet<TodoId>,
  id: TodoId,
  present: boolean,
): ReadonlySet<TodoId> {
  if (present === ids.has(id)) return ids;
  const next = new Set(ids);
  if (present) next.add(id);
  else next.delete(id);
  return next;
}
