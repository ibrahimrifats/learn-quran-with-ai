---
name: performance
description: Make the app faster or lighter, in one of four modes. audit = this app's own performance audit (startup, frame rate/hitches/jank, memory, app size, offline; Core Web Vitals, caching and bundle size on web) before a release. review = performance-aware code review of code, a PR/diff or a hot path using a CPU cost model (I/O, N+1, allocations, locks, exceptions, cache misses). hot-path = remove abstraction overhead in a measured hot loop (devirtualize, switch dispatch, lookup tables, SIMD). data-layout = data-oriented design for high-count data (struct padding, AoS to SoA, indexes instead of pointers, cache locality). Use for anything about speed, slowness, startup, memory, app size, scale or a slow loop. Replaces perf-scale-audit, perf-aware-code-review, hot-path-optimization and data-oriented-design.
---

# Performance

One entry point for four kinds of performance work that used to be separate
skills. Each mode's full instructions live unchanged in `modes/`. Read the mode
file you pick and follow it exactly; this page only chooses the mode and joins
them.

## Modes

| Mode | Old skill name | Read | Use when the request is about… |
| --- | --- | --- | --- |
| `audit` | `perf-scale-audit` | `modes/audit.md` | The app as a whole: startup, scrolling, frame rate, memory, app size, offline, Core Web Vitals and scale (web), "before a release" |
| `review` | `perf-aware-code-review` | `modes/review.md` | Reviewing given code, a PR/diff or a path for speed with the CPU cost model |
| `hot-path` | `hot-path-optimization` | `modes/hot-path.md` | One loop that is already known to be hot: virtual/protocol dispatch, tiny helpers, lookup tables, SIMD |
| `data-layout` | `data-oriented-design` | `modes/data-layout.md` | Data with many instances: struct size and padding, AoS→SoA, pointer→index, sparse fields, compact encodings |

## Picking the mode

1. If the user names a mode or an old skill name (for example `/performance hot-path`,
   "perf-scale-audit", "data-oriented design"), use that mode.
2. Otherwise go from the widest question to the narrowest, and stop at the
   first that fits:
   - "Is the app fast enough?" or no specific code named → `audit`.
   - Specific code, a PR or a diff named → `review`.
   - A loop already shown to be hot, and the cost is in the code's dispatch or
     branching → `hot-path`.
   - A loop already shown to be hot, and the cost is in memory reads (large
     arrays of structs, pointer chasing) → `data-layout`.
3. `hot-path` and `data-layout` often apply to the same loop. Do `data-layout`
   first (shrink and arrange the data), then `hot-path` (simplify the code that
   walks it), and report them together.

## How the modes chain

`audit` finds **where** the time or memory goes → `review` ranks **what** in
that code costs most → `hot-path` and `data-layout` fix a proven hot spot. Move
down the chain only with evidence: never apply `hot-path` or `data-layout` to
code no profile or measurement has shown to be hot.

## Rules shared by every mode

- **Measure first.** Each mode asks for a baseline; report before and after
  numbers with the tool named in the mode (Instruments, Macrobenchmark,
  Lighthouse, a benchmark).
- **Cold code stays readable.** UI glue, startup-once code, config and error
  paths keep their normal structure. The project's architecture (ports,
  adapters, `AGENTS.md` and `INVARIANTS.md` rules) wins over any layout or
  dispatch change.
- **`audit` doesn't edit.** It writes the plan as an OpenSpec change and waits
  for approval. The other modes propose code and apply it only when asked.
- **Correctness first.** Report correctness, security or race issues found on
  the way, under "Other issues" (as `review` requires), and hand deeper ones to
  `quality-review` (`qa` mode).
