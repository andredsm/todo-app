import { Todo } from './todo';

/** Every Filter, in the order the Filter links are shown. */
export const FILTERS = ['all', 'active', 'completed'] as const;

/** Which Todos are shown. Derived from the route; never persisted. */
export type Filter = (typeof FILTERS)[number];

/** Everything the app knows about one Filter. */
export interface FilterDefinition {
  /** The route path (inside the URL hash) that selects this Filter, e.g. 'active' for `#/active`. */
  readonly path: string;
  /** The text of the Filter's link. */
  readonly label: string;
  /** Shown when Todos exist but none of them match this Filter. */
  readonly emptyMessage: string;
  /** Whether a Todo is shown under this Filter. */
  readonly matches: (todo: Todo) => boolean;
}

export const FILTER_DEFINITIONS: Readonly<Record<Filter, FilterDefinition>> = {
  all: {
    path: '',
    label: 'All',
    // Never shown: when any Todo exists, All shows it.
    emptyMessage: 'No todos.',
    matches: () => true,
  },
  active: {
    path: 'active',
    label: 'Active',
    emptyMessage: 'No active todos.',
    matches: (todo) => !todo.completed,
  },
  completed: {
    path: 'completed',
    label: 'Completed',
    emptyMessage: 'No completed todos.',
    matches: (todo) => todo.completed,
  },
};

/** Whether an unknown value (e.g. route data) names a Filter. */
export function isFilter(value: unknown): value is Filter {
  return (FILTERS as readonly unknown[]).includes(value);
}
