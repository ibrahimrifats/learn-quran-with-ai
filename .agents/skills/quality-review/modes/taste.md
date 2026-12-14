---
name: "taste-audit"
description: "Apply 'software is disposable, taste is the moat' to a codebase: audit it, or build/refactor features with replaceable code and high-craft UX. Use when architecting, refactoring, or reviewing code/UI."
---

# Taste as the Moat, Software as Disposable

Principle: code is now cheap to write and rewrite (AI can regenerate it). What is NOT cheap is judgment: what to build, what to leave out, how it feels to use, and which decisions must stay stable. Optimize for **replaceability** in implementation and **craft** in user-facing design.

Two modes:
- **Build mode** (writing or refactoring a feature): follow the Build Rules, then run the Completion Checklist.
- **Audit mode** (user asks to audit/review the codebase): run Steps 1–5.

---

## Build Rules

### A. Keep software disposable (architecture & code)
- **Favor deletion over abstraction:** write straightforward, self-contained modules that can be deleted and rewritten in minutes, not rigid over-engineered frameworks.
- **Isolate boundaries:** keep business logic, UI, and external APIs decoupled behind thin interfaces so any layer can be swapped without cascading rewrites.
- **Zero dead code:** remove unused flags, fallback paths, and speculative utilities.
- **Avoid premature DRY:** duplicate a few lines rather than introduce a leaky shared abstraction too early.
- **Protect the durable parts:** DB schema, public API contracts, and core UX change only deliberately, with tests around them.

### B. Make taste the moat (UX, design & product)
- **Sweat the defaults:** features work intuitively out of the box with minimal configuration.
- **Polish the edges:** no raw error dumps, layout shifts, or awkward empty states. Loading, empty, and error states get the same care as the happy path.
- **Visual & copy clarity:** clean hierarchy, consistent spacing, concise human-readable microcopy. Remove clutter that doesn't serve the user's primary intent.
- **Question the feature, not just the bug:** before implementing a request, check whether a simpler UX flow removes the need for the feature.

### Completion Checklist (run before finishing any task)
1. **Replaceability:** could another developer or agent delete and rewrite this module cleanly in under 15 minutes?
2. **Simplicity:** did I add any unnecessary abstraction, dependency, or config?
3. **Craft:** does the UI/API feel effortless, intentional, and well-proportioned?
4. **Edge cases:** are loading, empty, and failure states handled gracefully?
5. **Durable parts:** did I touch schema, public APIs, or core UX? If yes, are tests in place and did the user approve?

---

## Audit Mode

### Step 1 — Map the codebase
- Read README, package/config files, folder structure, entry points, routes, DB schema, API contracts, tests.
- Write a 5–10 line summary: what the product does, who the user is, the core flow.

### Step 2 — Split DURABLE vs DISPOSABLE
DURABLE (high taste, change carefully):
- Data model / DB schema and migrations
- Public API contracts, URLs, event names
- Core user flow and UX decisions
- Naming of domain concepts
- Tests that encode product behavior (the spec)

DISPOSABLE (regenerate freely):
- Glue code, boilerplate, adapters, one-off scripts
- UI component internals behind a stable interface
- Code with good tests around it

Output a table: area | durable/disposable | why.

### Step 3 — Taste checks
For each, cite file:line evidence:
1. **Clarity of purpose:** features or code paths no user needs? Dead code, unused flags, duplicate implementations?
2. **Naming:** do names match the domain language a user would use?
3. **Interfaces & replaceability:** are boundaries thin and stable? Could each module be rewritten in under 15 minutes? Any over-engineered or premature shared abstractions?
4. **User experience:** loading/empty/error states, microcopy, layout shifts, latency, number of steps in the core flow.
5. **Consistency:** one way to do each thing (styling, spacing, errors, fetching, state)?
6. **Spec-as-tests:** can the core flow be regenerated safely because tests define the behavior? If not, flag it.
7. **Opinionated defaults:** does the product decide sensibly for the user, or push config and choices onto them? Could a simpler flow remove a feature entirely?

### Step 4 — Report
Write TASTE_AUDIT.md:
- TL;DR (3 bullets): biggest taste win, biggest taste gap, top action
- Durable vs disposable table
- Findings ranked by user impact (High/Med/Low), each with evidence and a concrete fix
- **Delete list:** code/features/dependencies to remove
- **Lock list:** contracts/schema that need tests before anyone regenerates nearby code

### Step 5 — Act (small, safe changes only)
- Delete obviously dead code, fix naming inconsistencies, add missing empty/error states, add tests around the core flow.
- Do NOT change DB schema, public APIs, or core UX without asking the user first.
- Run existing tests/lint after changes and report results.

---

## Rules
- Evidence over opinion: every finding needs a file reference.
- Prefer removing over adding.
- Judge by the end user's experience, not code cleverness.