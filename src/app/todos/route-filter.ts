import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { Filter } from './filter';

/**
 * The current Filter, derived from the active route's data (see `app.routes.ts`).
 * Must be called in an injection context.
 */
export function injectRouteFilter(): Signal<Filter> {
  const router = inject(Router);
  const read = (): Filter =>
    (router.routerState.snapshot.root.firstChild?.data['filter'] as Filter | undefined) ?? 'all';
  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(read),
    ),
    { initialValue: read() },
  );
}
