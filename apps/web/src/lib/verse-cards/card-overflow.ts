/**
 * Detects whether any text block on a rendered verse card overflows the card
 * bounds or overlaps another text block (for example a long translation
 * colliding with an absolutely positioned footer).
 *
 * Pure geometry helper: takes rects so the overlap rules can be unit-tested
 * without a full browser layout engine, plus a DOM wrapper for CardFrame.
 */

export interface BoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function rectsOverlap(a: BoxRect, b: BoxRect, tolerance = 2): boolean {
  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return overlapX > tolerance && overlapY > tolerance;
}

export function leavesBounds(box: BoxRect, bounds: BoxRect, tolerance = 1): boolean {
  return (
    box.left < bounds.left - tolerance ||
    box.top < bounds.top - tolerance ||
    box.right > bounds.right + tolerance ||
    box.bottom > bounds.bottom + tolerance
  );
}

export function hasBoxCollision(boxes: readonly BoxRect[], bounds: BoxRect, scale = 1): boolean {
  const boundTol = Math.max(0.5, 1.5 * scale);
  const overlapTol = Math.max(0.5, 2 * scale);

  for (let i = 0; i < boxes.length; i++) {
    if (leavesBounds(boxes[i], bounds, boundTol)) return true;
    for (let j = i + 1; j < boxes.length; j++) {
      if (rectsOverlap(boxes[i], boxes[j], overlapTol)) return true;
    }
  }
  return false;
}

function nearestBlock(node: Node, root: Element): HTMLElement | null {
  for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
    const tag = el.tagName;
    if (tag === "SVG" || tag === "STYLE" || tag === "SCRIPT") return null;
    if (el.getAttribute("aria-hidden") === "true") return null;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return null;
    if (style.display !== "inline" && style.display !== "inline-block") return el;
  }
  return null;
}

/**
 * Checks root scroll overflow, per-block clipped overflow, card-boundary exits,
 * and pairwise overlap between independent text blocks.
 */
export function hasCardOverflow(root: Element | null): boolean {
  if (!root) return false;
  if (root.scrollHeight > root.clientHeight + 1 || root.scrollWidth > root.clientWidth + 1) return true;

  const rootRect = root.getBoundingClientRect();
  if (rootRect.width <= 0 || rootRect.height <= 0) return false;
  const scale = rootRect.width / Math.max(root.clientWidth, 1);

  const blockSet = new Set<HTMLElement>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const block = nearestBlock(node, root);
    if (block) blockSet.add(block);
  }

  // Keep only innermost text-bearing blocks so a wrapper never collides with its own child.
  const blocks = [...blockSet].filter(
    (candidate) => ![...blockSet].some((other) => other !== candidate && candidate.contains(other)),
  );

  const boxes: BoxRect[] = [];
  for (const block of blocks) {
    const style = getComputedStyle(block);
    if (
      (style.overflowY === "hidden" || style.overflowY === "clip") &&
      block.scrollHeight > block.clientHeight + 1
    ) {
      return true;
    }
    const rect = block.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    boxes.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
  }

  return hasBoxCollision(
    boxes,
    { left: rootRect.left, top: rootRect.top, right: rootRect.right, bottom: rootRect.bottom },
    scale,
  );
}
