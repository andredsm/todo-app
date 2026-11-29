import { Subtodo, TodoId } from './todo';

/**
 * The edit-conflict policy for a list of rows: `rows` as they now are, plus every row in `heldIds`
 * that has left them (another tab deleted it, or it no longer matches the Filter), put back at its
 * position in `previousRows`. A row is held while it has input in progress (an open edit draft, an
 * open "add subtodo" field), so a refresh never takes that input away from under the user.
 */
export function keepHeldRows<T extends Subtodo>(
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

/** `ids` with `id` added when `held`, or removed when not. */
export function withHeld(ids: ReadonlySet<TodoId>, id: TodoId, held: boolean): ReadonlySet<TodoId> {
  if (held === ids.has(id)) return ids;
  const next = new Set(ids);
  if (held) next.add(id);
  else next.delete(id);
  return next;
}
