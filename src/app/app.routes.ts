import { Routes } from '@angular/router';
import { FILTERS, FILTER_DEFINITIONS } from './todos/filter';

/**
 * The Filter lives in the URL hash (`#/`, `#/active`, `#/completed`).
 * The routes render nothing themselves; they only carry the Filter in their data,
 * which the app reads (see `injectRouteFilter`). Unknown routes fall back to All.
 */
export const routes: Routes = [
  ...FILTERS.map((filter) => ({
    path: FILTER_DEFINITIONS[filter].path,
    pathMatch: 'full' as const,
    children: [],
    data: { filter },
  })),
  { path: '**', redirectTo: '' },
];
