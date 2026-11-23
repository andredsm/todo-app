import { Todo } from './todo';

/** Which Todos are shown. Derived from the route; never persisted. */
export type Filter = 'all' | 'active' | 'completed';

/** Whether a Todo is shown under the given Filter. */
export function matchesFilter(todo: Todo, filter: Filter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'active':
      return !todo.completed;
    case 'completed':
      return todo.completed;
  }
}
