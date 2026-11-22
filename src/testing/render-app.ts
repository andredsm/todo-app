import { EnvironmentProviders, Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import { App } from '../app/app';
import { appConfig } from '../app/app.config';
import { InMemoryTodoStorage } from '../app/todos/in-memory-todo-storage';
import { TODO_STORAGE } from '../app/todos/todo-storage';

export interface RenderAppOptions {
  /** The TodoStorage the app runs against. Defaults to a fresh, empty InMemoryTodoStorage. */
  storage?: InMemoryTodoStorage;
  /** Extra provider overrides; later entries win. */
  providers?: (Provider | EnvironmentProviders)[];
}

/**
 * Seam 1: renders the whole app (root component, real router, real TodoStore)
 * through the DOM, with only the TodoStorage port swapped for an InMemoryTodoStorage.
 */
export async function renderApp(options: RenderAppOptions = {}) {
  const storage = options.storage ?? new InMemoryTodoStorage();
  const result = await render(App, {
    providers: [
      ...appConfig.providers,
      { provide: TODO_STORAGE, useValue: storage },
      ...(options.providers ?? []),
    ],
  });
  return { ...result, storage };
}
