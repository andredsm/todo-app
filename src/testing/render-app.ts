import { EnvironmentProviders, Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import { App } from '../app/app';
import { appConfig } from '../app/app.config';

/**
 * Seam 1: renders the whole app (root component, real router, real providers)
 * through the DOM. Pass `providers` to override individual app providers
 * (e.g. swap a port for an in-memory adapter); later entries win.
 */
export async function renderApp(options: { providers?: (Provider | EnvironmentProviders)[] } = {}) {
  return render(App, {
    providers: [...appConfig.providers, ...(options.providers ?? [])],
  });
}
