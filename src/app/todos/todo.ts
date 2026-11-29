/** Identifies a Todo; stable for its whole life, even when its title changes. */
export type TodoId = string;

/**
 * The fields a Todo has at either level, top-level or Subtodo. Titles are always trimmed and
 * non-empty. Use it where code serves both levels alike (a row, the held-rows policy).
 */
export interface TodoFields {
  readonly id: TodoId;
  readonly title: string;
  readonly completed: boolean;
}

/**
 * A Todo that belongs to another Todo, as one of its parts.
 * It has no `subtodos` of its own: nesting stops at one level (see ADR 0004).
 */
export type Subtodo = TodoFields;

/**
 * A top-level Todo: a single thing the user intends to do.
 * Its Subtodos keep the order they were added in; a Todo with at least one is a Parent Todo.
 */
export interface Todo extends TodoFields {
  readonly subtodos: readonly Subtodo[];
}

/**
 * Generates a random (version 4) UUID for a new Todo. Built on crypto.getRandomValues rather than
 * crypto.randomUUID, which browsers only expose in secure contexts and so fails on plain-http pages.
 */
export function newTodoId(): TodoId {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
