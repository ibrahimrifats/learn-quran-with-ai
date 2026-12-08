/**
 * Pins every line break of a laid-out card, so a second layout can't wrap
 * differently. Used just before export: the PNG is laid out at 1× while the
 * preview may be on a 3× phone screen, and the browser rounds glyph widths
 * per pixel density, so one word can move to the next line. With the breaks
 * pinned, the image has exactly the lines the reader saw.
 *
 * How: walk the text, find where each word sits; when a word starts lower
 * than the one before it in the same block, put a <br> before it. Then turn
 * off wrapping in those blocks. Returns a function that undoes it all.
 *
 * Cost: one Range measurement per word, O(words); a long ayah is ~150 words.
 */

const WORD = /\S+/g;

function blockOf(node: Node): Element | null {
  for (let element = node.parentElement; element; element = element.parentElement) {
    const display = getComputedStyle(element).display;
    if (display !== "inline" && display !== "inline-block") return element;
  }
  return null;
}

interface Break {
  text: Text;
  offset: number;
}

export function freezeLineBreaks(root: HTMLElement): () => void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const lastTop = new Map<Element, number>();
  const breaks: Break[] = [];
  const range = document.createRange();

  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const block = blockOf(node);
    if (!block) continue;
    for (const match of node.data.matchAll(WORD)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      const previous = lastTop.get(block);
      // A new line starts lower by about a line height; half of the word's own height is a safe threshold.
      if (previous !== undefined && rect.top - previous > rect.height / 2) breaks.push({ text: node, offset: match.index });
      lastTop.set(block, rect.top);
    }
  }

  // Insert from the end, so earlier offsets in the same text node stay valid.
  const inserted: HTMLBRElement[] = [];
  const blocks = new Map<HTMLElement, string>();
  for (const { text, offset } of breaks.reverse()) {
    const after = offset > 0 ? text.splitText(offset) : text;
    const br = document.createElement("br");
    after.parentNode?.insertBefore(br, after);
    inserted.push(br);
    const block = blockOf(br) as HTMLElement | null;
    if (block && !blocks.has(block)) {
      blocks.set(block, block.style.whiteSpace);
      block.style.whiteSpace = "nowrap";
    }
  }

  return () => {
    for (const br of inserted) br.remove();
    for (const [block, whiteSpace] of blocks) block.style.whiteSpace = whiteSpace;
    root.normalize();
  };
}
