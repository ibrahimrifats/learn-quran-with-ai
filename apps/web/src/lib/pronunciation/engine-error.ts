import type { EngineErrorReason } from "@/types/pronunciation";

export class PronunciationEngineError extends Error {
  constructor(
    readonly reason: EngineErrorReason,
    options?: { cause?: unknown },
  ) {
    super(`Pronunciation engine: ${reason}`, options);
    this.name = "PronunciationEngineError";
  }
}

/** The SDK's error codes (TajweedErrorCode) folded into the few cases the UI can explain. */
const REASON_BY_SDK_CODE: Record<string, EngineErrorReason> = {
  invalid_key: "not_configured",
  server_rejected: "not_configured",
  sdk_too_old: "unsupported",
  needs_connection: "needs_connection",
  network_not_permitted: "needs_connection",
  download_failed: "needs_connection",
  storage_full: "storage_full",
  storage_failed: "storage_full",
  runtime_unsupported: "unsupported",
  model_incompatible: "unsupported",
  reference_missing: "unsupported",
  microphone_denied: "microphone_denied",
  microphone_unavailable: "microphone_unavailable",
};

export function toPronunciationEngineError(error: unknown) {
  if (error instanceof PronunciationEngineError) return error;

  const code = (error as { code?: unknown } | null)?.code;
  const reason = typeof code === "string" ? (REASON_BY_SDK_CODE[code] ?? "failed") : "failed";

  return new PronunciationEngineError(reason, { cause: error });
}

/** `cancelled` is how the SDK confirms our own cancel(): not something to show. */
export function isCancellation(error: unknown) {
  return (error as { code?: unknown } | null)?.code === "cancelled";
}
