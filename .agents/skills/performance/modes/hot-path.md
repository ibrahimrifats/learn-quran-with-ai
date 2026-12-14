---
name: hot-path-optimization
description: Eliminate abstraction overhead in performance-critical loops by replacing dynamic polymorphism, opaque getters, and fragmented helper functions with tagged unions, switch dispatch, lookup tables, and SIMD-friendly code. Use when the user asks to remove vtable overhead, devirtualize OOP hierarchies, speed up hot loops, replace Clean Code abstractions with faster alternatives, build table-driven math, or prepare loops for AVX/SIMD vectorization.
---

# Hot Path Optimization

Speed up CPU-bound hot loops by stripping away runtime abstraction barriers (virtual dispatch, opaque object boundaries, and fragmented single-responsibility calls) so the compiler and CPU can optimize and vectorize the actual computation.

## When to Use

- A hot loop iterates over polymorphic base-class pointers or interfaces and calls virtual methods per item.
- Performance-critical code is split across tiny single-purpose helper methods that prevent cross-operation fusion and hide shared math patterns.
- The user asks to benchmark, devirtualize, or refactor OOP "Clean Code" abstractions into faster procedural, table-driven, or SIMD-ready code.

## Steps

### 1. Isolate the Hot Loop and Measure Baseline

Confirm the target code actually runs in a tight or high-frequency loop before removing abstractions. Establish a repeatable benchmark metric (such as CPU cycles per item or wall-clock time) in both cold-cache and warm-cache runs so every refactor is verified quantitatively.

### 2. Replace Polymorphism with Flat Tagged Unions and Switch Dispatch

Virtual functions force pointer indirection (arrays of pointers to heap-allocated subclasses) and hide implementations behind vtables, blocking inlining and compiler optimization:

- Flatten the class hierarchy into a single contiguous array of fixed-size structs or tagged unions with an explicit type enum.
- Replace virtual method calls with a switch statement on the type tag so all variants sit in one place and the compiler can see every branch.

### 3. Expose Internals to Extract Table-Driven Math

Grouping code by operation (via a switch) instead of scattering it across class files reveals shared formulas across types:

- Normalize fields across variants where practical (for example, duplicating a single dimension into both width and height slots) so every variant runs the same formula.
- Move per-type constants or weights into a compact lookup table indexed by the type enum.
- Collapse the switch into a single branchless expression using the lookup table.

### 4. Fuse Multi-Property Operations in the Hot Path

Avoid calling multiple small getters or separate helpers per iteration when computing a combined result:

- Combine related properties (such as a base formula and a per-type weighting factor) directly into one precomputed lookup table or fused calculation.
- Break loop-carried dependencies (for example, using multiple accumulators when summing in a loop) so out-of-order CPU execution pipelines stay full.

### 5. Enable SIMD / Vectorization When Needed

Once data is contiguous and branching is eliminated via lookup tables, check whether the compiler auto-vectorizes the loop. For maximum throughput in critical kernels, structure the loop for explicit SIMD instructions (such as SSE, AVX, or NEON).

### 6. Report Results and Trade-offs

Present the refactored code alongside:

- The specific abstraction barriers removed (vtable dispatch, pointer chasing, branching, or fragmented calls).
- Expected or measured impact on cycles per item and compiler optimization visibility.
- Maintainability trade-offs, noting where standard DRY composition should still be kept outside the hot path.

## Gotchas

- **Applying to cold code:** Do not sacrifice readability or encapsulation in low-frequency, I/O-bound, or UI glue code where abstraction cost is negligible.
- **Blindly following DRY inside lookup tables:** Duplicating precomputed constants across specialized lookup tables is worthwhile on hot paths when it eliminates runtime branches or extra lookups.
- **Unverified assumptions:** Always check compiler assembly output or benchmark before and after, as loop-carried dependencies or memory bandwidth can mask dispatch gains.
