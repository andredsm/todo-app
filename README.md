# Todos

A small todo app showing modern Angular: standalone components, signals, zoneless change detection and strict TypeScript, with no state library.

**Live:** https://andredsm.github.io/todo-app/

## Development

```sh
npm ci
npm start        # dev server at http://localhost:4200
npm run verify   # lint, unit/component tests, e2e
```

## Deployment

Every push to `main` runs CI, and once it passes, the tested production build is deployed to GitHub Pages. The production build uses the base href `/todo-app/`. It is written to `dist/pages/todo-app/` so that the e2e suite can serve `dist/pages` and load the app from the same `/todo-app/` path that Pages uses.

One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**. Pages on a free plan needs a public repo, so until then the deploy job fails on `main`.
