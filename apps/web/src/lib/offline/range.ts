export interface ByteRange {
  start: number;
  /** Inclusive, as in the Content-Range header. */
  end: number;
}

/**
 * Parses a single-range "bytes=" header against a body of `size` bytes, so a
 * cached MP3 can answer the Range requests audio players send (Safari only
 * plays audio that is served this way). Returns null when the header is
 * missing, malformed, multi-range or unsatisfiable: the caller then answers
 * with the whole file (or 416).
 *
 * The same logic is inlined in public/sw.js; this copy is what the tests run.
 */
export function parseRange(header: string | null, size: number): ByteRange | null {
  const match = header?.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!match || size <= 0) return null;

  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return null;

  // "bytes=-500": the last 500 bytes.
  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (suffix === 0) return null;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);
  if (start >= size || end < start) return null;

  return { start, end };
}
