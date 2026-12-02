---
name: feature-design
description: Use when adding a feature, refactoring, or changing architecture in Noor (learn-quran-with-ai), for example the Arabic dictionary, word-by-word, verb forms, bookmarks or the AI assistant.
---

# Feature design (planned work)

Planned work goes through OpenSpec, so the plan is reviewable before code exists.

1. **Define.** Link or create a GitHub issue. Then create an OpenSpec change with the `openspec-propose` skill. The proposal needs a measurable goal, for example "dictionary search p95 < 100 ms on a mid-range phone" or "surah page JS < 150 KB".
2. **Generate.** List 2–3 real options. Never stop at the first idea.
3. **Evaluate.** Compare the options on latency, bundle size, cacheability, maintenance, accessibility, i18n/RTL and running cost. Recommend one. **Stop and wait for the maintainer's approval.**
4. **Implement.** Use the `openspec-apply-change` skill. Make small steps, and tests must pass after each one (`make check`). For a new data feature, follow the `add-data-feature` skill: port → adapter → one line in `services.ts`.
5. **Review.** Measure the result against the goal. Archive with `openspec-archive-change`. If the architecture changed, add an ADR in `docs/adr/`. Close the issue.

## Where things go

| Kind of change | Location |
| --- | --- |
| Data contract (port) | `apps/web/src/data/ports/` (the planned ones already exist in `planned-ports.ts`) |
| Data shapes | `apps/web/src/types/` (for example `dictionary.ts`, `word.ts`) |
| Implementation (adapter) | `apps/web/src/data/adapters/` |
| Wiring | `apps/web/src/data/services.ts`, and only there |
| Database | a new file in `apps/web/supabase/migrations/`; never edit a migration that has already run |
| UI text | `apps/web/src/i18n/messages/en.json` first; other languages fall back to English |

Read `docs/architecture.md` (layers, SOLID, the planned dictionary schema) and `INVARIANTS.md` before proposing.
