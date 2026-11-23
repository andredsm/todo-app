import { Routes } from '@angular/router';
import { Filter } from './todos/filter';

/**
 * The Filter lives in the URL hash (`#/`, `#/active`, `#/completed`).
 * The routes render nothing themselves; they only carry the Filter in their data,
 * which the app shell reads (see `filterFromRoute`). Unknown routes fall back to All.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', children: [], data: { filter: 'all' satisfies Filter } },
  { path: 'active', children: [], data: { filter: 'active' satisfies Filter } },
  { path: 'completed', children: [], data: { filter: 'completed' satisfies Filter } },
  { path: '**', redirectTo: '' },
];
