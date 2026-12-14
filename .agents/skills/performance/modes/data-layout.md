---
name: data-oriented-design
description: Audit and optimize data structures and memory layouts using Data-Oriented Design (DoD) principles to reduce memory footprint and CPU cache misses. Use when the user asks to optimize structs, reduce memory usage, improve cache locality, refactor AoS to SoA, eliminate struct padding, replace pointers with indexes/handles, or speed up high-throughput code in Zig, C, C++, Rust, C#, Swift, or Go.
---

# Data-Oriented Design

Optimize high-volume data structures for CPU cache efficiency by shrinking per-item memory footprint, eliminating padding, and aligning memory layout with actual access patterns.

## When to Use

- The user wants to speed up memory-bound code, parsers, compilers, game loops, simulations, or high-throughput backends.
- The user asks to audit a struct, class, AST node, or entity layout for padding, alignment, or cache misses.
- The user wants to refactor object-oriented polymorphism, pointer-heavy graphs, or wide tagged unions into cache-friendly layouts.

## Steps

### 1. Identify the Hot Data

Locate the struct, node, or record that has the highest instance count in memory or is traversed most frequently in tight loops. Focusing on the most abundant type yields the largest reduction in cache line evictions (typically 64 bytes per cache line).

### 2. Calculate Current Size and Alignment

Before proposing changes, compute the exact byte layout so improvements are verifiable:

- Determine each field's size and natural alignment.
- Place fields sequentially, inserting padding before any field whose offset is not a multiple of its alignment.
- Pad the end of the struct so total size is a multiple of the struct's largest field alignment.
- Record baseline metrics: bytes per element, alignment, and total footprint for a representative count (e.g., 10,000 elements).

### 3. Apply Footprint Reduction Strategies

Evaluate each strategy in order and apply only those that fit the workload's real data distribution:

- **Recompute instead of memoize:** CPU arithmetic is orders of magnitude faster than main RAM reads. Drop cached derived fields (such as line/column numbers or end offsets) that can be computed lazily when needed.
- **Replace pointers with indexes:** On 64-bit systems, pointers cost 8 bytes and force 8-byte alignment. Store elements in contiguous arrays and reference them with u32 (or smaller) indexes to halve reference size and reduce alignment to 4 bytes.
- **Store booleans out of band:** A 1-bit boolean often costs 4 to 8 bytes due to struct padding and causes branch checks in loops. Split items into separate arrays by state (for example, alive and dead arrays) so hot loops iterate only over active items with zero flag loads or branches.
- **Eliminate padding with Struct of Arrays (SoA):** Convert an Array of Structs (AoS) into parallel arrays per field (such as a multi-array list). Grouping identical types removes inter-element padding and packs hot fields densely into 64-byte cache lines.
- **Move sparse fields to side hashmaps:** If a field is empty or default for most instances (such as 80% to 90% of items), remove it from the core struct and store it in a hashmap keyed by the element's array index.
- **Use compact encodings over polymorphism or wide tagged unions:** Replace heap-allocated subclasses or bloated tagged unions with a 1-byte tag, a small fixed-size common payload, and an external extra-data array. Fold small enums and booleans directly into distinct tag variants, and repurpose payload slots based on the tag to match the most common real-world cases.

### 4. Verify and Present the Trade-offs

Provide a concise before-and-after breakdown:

- Show a table comparing old vs. new size per item, alignment, and total memory for N items.
- Provide the refactored data layout in the user's target language.
- Call out any trade-offs introduced (such as index bounds, recomputation cost, or serialization simplicity with contiguous arrays).

## Gotchas

- **Type safety with raw indexes:** Replacing typed pointers with plain u32 indexes can hide argument-swap bugs. Wrap indexes in distinct newtypes or typed handles (e.g., `enum(u32)` in Zig or tuple structs in Rust) to preserve compile-time safety.
- **Premature optimization on cold structs:** Do not complicate rare or small-count structs. Only apply DoD where instance counts or loop frequency justify the layout complexity.
- **Guessing data distributions:** Encoding strategies and sparse hashmaps depend on actual runtime ratios. State your distribution assumptions clearly and advise profiling with real workloads.
- **Ignoring heap allocation overhead:** Avoid per-object malloc/heap allocations inside hot loops, as allocator calls can trigger expensive kernel calls and scatter objects across cache lines.
