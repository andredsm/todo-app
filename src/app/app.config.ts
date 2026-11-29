import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { routes } from './app.routes';
import { LocalStorageTodoStorage } from './todos/local-storage-todo-storage';
import { TODO_STORAGE } from './todos/todo-storage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation()),
    { provide: TODO_STORAGE, useFactory: () => new LocalStorageTodoStorage(() => localStorage) },
  ],
};
