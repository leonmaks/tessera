/** Renderer-only text fragment bounds in physical CSS coordinates. */
export interface TextFragment { left: number; right: number; top: number; bottom: number; }

/** One decision controls both the last line's marker and the paint cutoff. */
export function visibleTextLines(fragments: readonly TextFragment[], bottom: number): { last: TextFragment | undefined; clipAt: number } {
  const lines: TextFragment[] = [];
  for (const fragment of fragments) {
    if (fragment.bottom <= fragment.top) continue;
    const line = lines.find(line => fragment.top < line.bottom && fragment.bottom > line.top);
    if (line) {
      line.left = Math.min(line.left, fragment.left); line.right = fragment.right;
      line.top = Math.min(line.top, fragment.top); line.bottom = Math.max(line.bottom, fragment.bottom);
    } else lines.push({ ...fragment });
  }
  lines.sort((a, b) => a.top - b.top);
  let last: TextFragment | undefined, clipAt = bottom;
  for (const line of lines) {
    if ((line.top + line.bottom) / 2 <= bottom) last = line;
    else clipAt = Math.min(clipAt, line.top);
  }
  return { last, clipAt };
}

/** Presentation-only DOM measurement. No editor nodes or document content are modified. */
export function textEndPosition(surface: HTMLElement, frame: HTMLElement, full = false): { left: number; top: number; clipBottom: number } {
  const box = surface.getBoundingClientRect(), outer = frame.getBoundingClientRect();
  const scale = box.width / surface.offsetWidth || 1;
  const bottom = full ? Infinity : box.bottom;
  const right = box.right - 4 * scale;
  const fragments: TextFragment[] = [];
  const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.height && rect.top >= box.top - scale && rect.left < right) fragments.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
    }
  }
  const { last, clipAt } = visibleTextLines(fragments, bottom);
  const clipBottom = full ? 0 : Math.max(0, (box.bottom - clipAt) / scale);
  const tail = surface.lastElementChild?.getBoundingClientRect();
  if (tail && tail.bottom <= bottom && (!last || tail.top > last.bottom)) {
    return { left: Math.max(4, (box.left - outer.left) / scale + 4), top: Math.max(0, (tail.top - outer.top) / scale), clipBottom };
  }
  return {
    left: Math.max((box.left - outer.left) / scale + 4, Math.min(((last?.right ?? box.left) - outer.left) / scale + 2, (right - outer.left) / scale - 12)),
    top: Math.max((box.top - outer.top) / scale, Math.min(((last ? (last.top + last.bottom) / 2 : box.top + 14 * scale) - outer.top) / scale - 8, (bottom - outer.top) / scale - 16)),
    clipBottom,
  };
}
