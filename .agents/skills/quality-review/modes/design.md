---
name: software-design-review
description: Design and review software architectures, modules, APIs, and error handling to minimize complexity using deep abstractions and strategic programming principles. Use when the user asks for a design review, wants to simplify a complex codebase, refactor shallow classes or over-fragmented functions ("classitis"), clean up excessive exception handling, design cleaner module interfaces, or prevent technical debt.
---

# Software Design Review

Reduce long-term codebase complexity by designing deep modules with simple interfaces, eliminating unnecessary error conditions, and applying strategic refactoring during code and architecture reviews.

## When to Use

- The user asks for a code review or architecture review focused on design quality rather than just syntax or bugs.
- A codebase suffers from "classitis" (too many tiny classes, shallow pass-through wrappers, or skinny abstraction layers).
- Error handling and exception boilerplate dominate control flow or force callers to wrap routine operations in try/catch blocks.
- The user is designing a new API, module, or subsystem and wants to keep the common case simple while staying resilient to future changes.

## Steps

### 1. Audit for Complexity Red Flags

Inspect the code or design proposal for concrete warning signs before suggesting structural changes:

- **Shallow modules:** Classes, methods, or wrappers whose interface complexity rivals or exceeds the implementation hidden behind them.
- **Classitis and arbitrary length limits:** Code split into tiny functions or classes purely to satisfy line-count rules, forcing readers to jump across files to understand one concept.
- **Skinny pass-through layers:** Adjacent layers that expose nearly identical interfaces and duplicate concepts without adding meaningful abstraction.
- **Exception proliferation:** Defensive throws on routine edge cases that force callers into repetitive guard or catch logic.
- **Tactical hacks:** Minimal-diff patches (such as reaching into globals or leaking internals) that get a feature working today at the cost of compounding future complexity.

### 2. Deepen Abstractions and Simplify Interfaces

Restructure modules to maximize depth (large functionality hidden behind a small, intuitive interface):

- **Optimize for the common case:** Make the default usage require minimal setup (for example, provide sensible defaults like buffering out of the box instead of forcing callers to compose three wrapper objects).
- **Merge shallow fragments:** Combine over-split helper classes or methods when merging produces a simpler, more cohesive interface, even if the resulting method is longer.
- **Make modules slightly general-purpose:** When designing a specialized component, check whether generalizing its interface slightly makes it both simpler to understand and cleaner to separate from caller logic.

### 3. Define Errors Out of Existence

Minimize the number of places where callers must handle exceptions:

- **Redefine semantics for edge cases:** Design operations so normal behavior naturally handles boundary inputs (for example, making delete/unset idempotent if the target is already absent, or clipping substring bounds to valid overlap).
- **Throw only on broken contracts:** Reserve exceptions for cases where a module genuinely cannot fulfill its contract (such as I/O failures) and where propagating up multiple stack frames provides real value.
- **Fail fast on unrecoverable states:** For catastrophic, rare conditions (such as out-of-memory in typical applications), prefer logging and crashing cleanly over complex, untestable recovery paths.

### 4. Apply Strategic Refactoring

Guide changes with a strategic mindset rather than tactical patching:

- Ask: "If we were designing this from scratch knowing what we know today, how would it look?"
- Propose incremental improvements (roughly 10% to 20% extra investment per change) so every touched area ends up cleaner than before.
- Present concrete before-and-after interface designs explaining how each change reduces cognitive load for callers.

## Gotchas

- **Eliminating real errors blindly:** Never swallow or ignore failures that violate the caller's contract (like disk I/O errors or invalid single-element lookups with no sensible default).
- **Over-generalizing for hypothetical futures:** Keep generalizations modest and grounded in simplifying today's interface; avoid speculative frameworks for requirements that may never arrive.
- **Ignoring hot-path performance constraints:** Layering manages complexity, but too many skinny layers hurt performance. On performance-critical paths, keep layers few and coarse-grained.
- **Confusing style nits with design review:** Focus feedback on module boundaries, information hiding, and interface simplicity rather than formatting or naming trivia.
