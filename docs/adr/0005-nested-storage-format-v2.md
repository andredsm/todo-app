# Subtodos are stored nested, under a new `todos:v2` key

Subtodos ([ADR 0004](0004-subtodos-one-level-deep.md)) change the persisted shape, so storage moves to a new key `todos:v2` holding `{ version: 2, todos }`, where every top-level Todo carries a `subtodos` array (empty when it has none). Nesting, rather than a flat list with a `parentId`, makes the one-level limit a property of the data instead of a rule to validate. We use a new key instead of adding an optional field under `todos:v1`, because the v1 code accepts unknown fields but would not reliably keep them when it rewrites the list.

## Consequences

- On load, when `todos:v2` is absent and `todos:v1` exists, the v1 list is migrated (each Todo gets `subtodos: []`). `todos:v1` is never deleted, in the spirit of [ADR 0001](0001-localstorage-only-behind-a-storage-port.md): a bad read must not destroy a person's list.
- A tab still running the old code keeps writing `todos:v1`, which new tabs ignore once `todos:v2` exists. Accepted: it only happens across a deploy.
