# Application state uses plain Angular signals, with no state-management library

All state lives in a signals-based `TodoStore` service: no NgRx, NgRx SignalStore, or similar. The state is one list of Todos with a handful of commands, so a store library would add ceremony and indirection without solving a real problem, and the app is meant to showcase idiomatic modern Angular. Don't add one unless state grows well beyond a single list (e.g. multiple lists, server sync, undo history).
