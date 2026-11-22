# Todos persist in localStorage only, behind a storage port

There is no backend: Todos live in the browser's `localStorage` under a single versioned key (`todos:v1`), so data is per-browser and never syncs across devices. All persistence goes through one storage service with a narrow interface, so components and the Todo store never touch `localStorage` directly; a backend (own API or hosted) can replace it later without changing them.

## Consequences

- Corrupt stored data is never overwritten until the first change, so a bad read can't silently destroy a person's list.
- When `localStorage` is unavailable the app falls back to memory without telling the user.
- Multiple open tabs reconcile through the `storage` event, last write wins; there is no merge.
