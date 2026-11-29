/** Identifies a Todo; stable for its whole life, even when its title changes. */
export type TodoId = string;

/** A single thing the user intends to do. Titles are always trimmed and non-empty. */
export interface Todo {
  readonly id: TodoId;
  readonly title: string;
  readonly completed: boolean;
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
