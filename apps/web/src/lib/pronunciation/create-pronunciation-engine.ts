import { pronunciationConfig } from "@/config/pronunciation";
import type { PronunciationEngine } from "@/types/pronunciation";

import { createMockPronunciationEngine } from "./mock-pronunciation-engine";
import { createTajweedFormerEngine } from "./tajweedformer-engine";

/** The one place that decides which engine the reader uses. */
export function createPronunciationEngine(): PronunciationEngine {
  if (pronunciationConfig.engine === "mock") return createMockPronunciationEngine();

  return createTajweedFormerEngine();
}
