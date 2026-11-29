# Todos can have Subtodos, one level deep

The original spec kept the model a flat list of Todos. We are extending it so that a Todo can have Subtodos ([#16](https://github.com/andredsm/todo-app/issues/16)). A Subtodo is a full Todo (title, Completed/Active, rename, delete), not a lighter checklist item, so it reuses the existing language and behaviour. Nesting stops at one level: a Subtodo cannot have Subtodos. Arbitrary trees would multiply the edge cases (cascading completion, counts, Filters, indentation) for little gain in a personal todo list.

A Parent Todo is Completed if and only if all of its Subtodos are Completed. Toggling the parent toggles all its Subtodos; completing the last Active Subtodo completes the parent; reactivating a Subtodo, or adding one, reactivates it. We chose this over independent states so that the screen never shows a contradiction (a Completed parent with Active parts), which also keeps counts, Filters and Clear completed simple.

## Consequences

- Deleting a Parent Todo deletes its Subtodos with it.
- A Subtodo is only ever created inside its Parent Todo and stays there; Todos cannot move between levels.
