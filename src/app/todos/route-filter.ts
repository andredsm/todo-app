import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { Filter, isFilter } from './filter';

/**
 * The current Filter, derived from the active route's data (see `app.routes.ts`).
 * Falls back to All when the route carries no valid Filter. Must be called in an injection context.
 */
export function injectRouteFilter(): Signal<Filter> {
  const router = inject(Router);
  const read = (): Filter => {
    const value: unknown = router.routerState.snapshot.root.firstChild?.data['filter'];
    return isFilter(value) ? value : 'all';
  };
  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(read),
    ),
    { initialValue: read() },
  );
}
