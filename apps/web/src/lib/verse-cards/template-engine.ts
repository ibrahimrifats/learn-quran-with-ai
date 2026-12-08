/**
 * A tiny renderer for the card templates exported from the design canvas.
 * A template is HTML with three kinds of placeholder:
 *
 *   {{name}}                          the value, HTML-escaped
 *   <sc-if value="{{ name }}">…</sc-if> kept only when the value is truthy
 *
 * Keeping the designer's HTML, rather than retyping it as JSX, is what
 * makes the cards match the design exactly. Every value is escaped, so
 * Quran text or a translation can never inject markup.
 */

export type TemplateValues = Record<string, string | number | boolean>;

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** Innermost <sc-if> first, so nested blocks resolve correctly. */
const IF_BLOCK = /<sc-if value="\{\{\s*(\w+)\s*\}\}"[^>]*>((?:(?!<sc-if\b)[\s\S])*?)<\/sc-if>/g;
const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;

export function renderTemplate(template: string, values: TemplateValues): string {
  let html = template;
  for (let previous = ""; previous !== html; ) {
    previous = html;
    html = html.replace(IF_BLOCK, (_, name: string, body: string) => (values[name] ? body : ""));
  }
  return html.replace(PLACEHOLDER, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Card template value missing: ${name}`);
    return escapeHtml(String(value));
  });
}

/**
 * SVG ids (gradients, patterns, clip paths) must be unique on the page: the
 * gallery shows many cards at once, and two cards with the same id would
 * borrow each other's gradient. Each rendered card gets its own suffix.
 */
export function scopeSvgIds(html: string, scope: string): string {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  if (!ids.size) return html;
  return html.replace(/\bid="([^"]+)"|url\(#([^)]+)\)|href="#([^"]+)"/g, (match, id?: string, url?: string, href?: string) => {
    if (id && ids.has(id)) return `id="${id}-${scope}"`;
    if (url && ids.has(url)) return `url(#${url}-${scope})`;
    if (href && ids.has(href)) return `href="#${href}-${scope}"`;
    return match;
  });
}
