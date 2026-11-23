/** Identifies a Todo; stable for its whole life, even when its title changes. */
export type TodoId = string;

/** A single thing the user intends to do. Titles are always trimmed and non-empty. */
export interface Todo {
  readonly id: TodoId;
  readonly title: string;
  readonly completed: boolean;
}
