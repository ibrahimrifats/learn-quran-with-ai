# 0001: Ports and adapters for all app data

- Status: accepted
- Date: 2026-12-02

## Context
Features planned for the future (an Arabic dictionary, word-by-word meanings, verb forms, bookmarks, an AI assistant) will each need data from different places: files, Supabase, maybe a FastAPI service. Contributors come and go, so features must be addable without editing existing ones.

## Decision
Pages depend only on small interfaces (ports) in `src/data/ports/`. Classes (adapters) in `src/data/adapters/` implement them, with their sources injected. `src/data/services.ts` is the only place that wires adapters to ports. ESLint blocks UI code from importing data sources directly.

## Consequences
- A new feature is a new port, a new adapter and one line in `services.ts` (open/closed).
- Adapters are unit-tested with fakes.
- It's slightly more indirection than calling Supabase in a page. That's worth it once there are several sources.

## Alternatives considered
- Calling Supabase or `fetch` directly in pages: fastest to write, but couples every page to one backend.
- A single large repository object: grows without limit and breaks interface segregation.
