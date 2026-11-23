import { BrowserPlatformLocation, Location, PlatformLocation } from '@angular/common';
import { EnvironmentProviders, Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import { App } from '../app/app';
import { appConfig } from '../app/app.config';
import { InMemoryTodoStorage } from '../app/todos/in-memory-todo-storage';
import { TODO_STORAGE } from '../app/todos/todo-storage';

export interface RenderAppOptions {
  /** The TodoStorage the app runs against. Defaults to a fresh, empty InMemoryTodoStorage. */
  storage?: InMemoryTodoStorage;
  /** The route the app starts on, e.g. '/active' (the URL hash becomes `#/active`). Defaults to '/'. */
  url?: string;
  /** Extra provider overrides; later entries win. */
  providers?: (Provider | EnvironmentProviders)[];
}

/**
 * Seam 1: renders the whole app (root component, real router, real TodoStore)
 * through the DOM, with only the TodoStorage port swapped for an InMemoryTodoStorage.
 * The router runs on jsdom's real URL (hash location), so tests can read and set `window.location.hash`.
 */
export async function renderApp(options: RenderAppOptions = {}) {
  const storage = options.storage ?? new InMemoryTodoStorage();
  window.history.replaceState(null, '', `#${options.url ?? '/'}`);
  const result = await render(App, {
    providers: [
      ...appConfig.providers,
      // TestBed and Testing Library's RouterTestingModule mock the location; use the real
      // browser-backed ones so the router reads and writes jsdom's URL hash.
      { provide: PlatformLocation, useClass: BrowserPlatformLocation },
      { provide: Location, useClass: Location },
      { provide: TODO_STORAGE, useValue: storage },
      ...(options.providers ?? []),
    ],
  });
  // Let the initial navigation (and any redirect) settle before the test looks at the DOM.
  await result.fixture.whenStable();
  return { ...result, storage };
}
