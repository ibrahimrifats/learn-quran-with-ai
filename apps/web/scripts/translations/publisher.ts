/**
 * Who made a translation, from QuranEnc's title:
 * "Bengali Translation - Rowwad Translation Center" → "Rowwad Translation Center".
 */
export function publisherFromTitle(title: string): string {
  const dash = title.indexOf(" - ");
  if (dash < 0) return title.trim();
  return title.slice(dash + 3).replace(/^issued by /, "").trim();
}
