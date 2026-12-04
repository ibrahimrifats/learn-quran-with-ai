export type ReaderMode = "read" | "ai" | "memorize";

export type ReaderView = "list" | "flow";

export type PermissionDialog = "ask" | "denied" | null;

export const READER_MODES: ReaderMode[] = ["read", "ai", "memorize"];

export const READER_VIEWS: ReaderView[] = ["list", "flow"];

export function isReaderMode(value: unknown): value is ReaderMode {
  return typeof value === "string" && READER_MODES.includes(value as ReaderMode);
}
