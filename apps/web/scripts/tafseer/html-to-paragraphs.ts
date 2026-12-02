const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/**
 * Turns tafseer HTML ("<p>…</p><p><b>Heading</b></p>…") into plain-text
 * paragraphs. The reader renders paragraphs as text, never as HTML, so
 * nothing from the source can inject markup or scripts into the page.
 */
export function htmlToParagraphs(html: string): string[] {
  return html
    .split(/<\/?p\b[^>]*>|<br\s*\/?>/i)
    .map((chunk) =>
      chunk
        .replace(/<[^>]*>/g, "")
        .replace(/&[#a-z0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity)
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((paragraph) => paragraph.length > 0);
}
