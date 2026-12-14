---
name: quality-review
description: Review code, a PR/diff, a feature, a module or the whole codebase for quality, in one of three modes, or all of them. design = architecture and module design (deep modules, simple interfaces, classitis, too many exceptions, tactical hacks, technical debt). qa = adversarial QA that tries to break it (edge cases, races, idempotency, transactions, security, resilience, business logic). taste = "software is disposable, taste is the moat" (what to delete, durable vs disposable, UX polish of loading/empty/error states; also build mode for writing features with replaceable code). Use when asked to review, audit, QA, stress-test, attack, find edge cases in, simplify, or judge the design or taste of code. Replaces software-design-review, adversarial-qa-engineer and taste-audit. For speed, use the performance skill.
---

# Quality Review

One entry point for three kinds of review that used to be separate skills. Each
mode's full instructions live unchanged in `modes/`. Read the mode file you
pick and follow it exactly; this page only chooses the mode and joins them.

## Modes

| Mode | Old skill name | Read | Use when the request is about… |
| --- | --- | --- | --- |
| `design` | `software-design-review` | `modes/design.md` | Module boundaries, interfaces, shallow classes or "classitis", pass-through layers, too many exceptions, tactical hacks, technical debt, designing a new API or module |
| `qa` | `adversarial-qa-engineer` | `modes/qa.md` | Breaking it: edge cases, race conditions, idempotency, transactions and rollbacks, input attacks, auth, timeouts, invalid state transitions |
| `taste` | `taste-audit` | `modes/taste.md` | What to delete, durable vs disposable code, UX polish (loading, empty and error states, copy, defaults), a `TASTE_AUDIT.md`; also **build mode** while writing a feature |
| `all` | (new) | all three, in the order below | "Review this PR", "full review" or anything that doesn't name one kind |

## Picking the mode

1. If the user names a mode or an old skill name (for example `/quality-review qa`,
   "adversarial QA", "taste audit", "design review"), use that mode.
2. Otherwise match the request to the "Use when" column above.
3. If several fit, or none clearly does, use `all`.
4. If the request is about **speed, memory, startup or app size**, stop and use
   the `performance` skill instead; it holds the CPU cost-model review.

## `all` mode: one review, three passes

Run the passes in this order. Each one narrows what the next must look at:

1. **`design`**: structure first, because a wrong boundary makes the other
   findings move anyway.
2. **`qa`**: then try to break the code as it is now.
3. **`taste`** (audit mode): last, what the user sees and what can be deleted.

Write **one** report with one section per pass, each in that mode's own output
format (`qa` keeps its exact `[Severity: …]` block, `taste` keeps its Delete and
Lock lists). Put the same issue in only one section, under the pass that names
its real cause, and refer to it from the others. Start the report with a
three-line TL;DR covering the most important finding of each pass.

## Where the modes disagree, and the rule to follow

- **Exceptions and errors.** `design` says to define errors out of existence;
  `qa` says to hunt for unhandled failures. Both hold: remove error cases by
  changing the semantics (idempotent delete, clipped ranges), never by
  swallowing a real failure. A failure that breaks the caller's contract still
  needs handling, and `qa` should test it.
- **Abstraction.** `design` says to merge shallow layers into deep modules;
  `taste` says to keep modules disposable and avoid premature DRY. Both point
  the same way: few, deep, independent modules with thin interfaces, each one
  replaceable. Don't add a shared abstraction to satisfy either mode.
- **Splitting code.** `design` warns against splitting code to satisfy line
  limits. The project's own file-size rule in `AGENTS.md` still applies to
  files; split by concept, never mid-idea.
- **Crashing.** `design` allows failing fast on unrecoverable states. In a
  shipped app a crash is what the user sees, so reserve it for programmer
  errors, never for network, disk or user-input failures.
- **Changes.** Every mode reports first. Only `taste` Step 5 makes small, safe
  edits, and no mode changes a schema, public API, data contract or core UX
  without the developer's approval (`INVARIANTS.md` rules win over every mode).
