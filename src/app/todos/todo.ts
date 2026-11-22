/** A single thing the user intends to do. Titles are always trimmed and non-empty. */
export interface Todo {
  readonly id: string;
  readonly title: string;
  readonly completed: boolean;
}
