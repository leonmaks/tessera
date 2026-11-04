/** Presentation-only DOM measurement. No editor nodes or document content are modified. */
export function textEndPosition(surface: HTMLElement, frame: HTMLElement): { left: number; top: number } {
  const box = surface.getBoundingClientRect(), outer = frame.getBoundingClientRect();
  const scale = box.width / surface.offsetWidth || 1;
  const style = getComputedStyle(surface);
  const bottom = box.bottom - parseFloat(style.paddingBottom) * scale;
  const right = box.right - 4 * scale;
  let last: DOMRect | undefined;
  const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.height && rect.bottom <= bottom + scale && rect.top >= box.top - scale && rect.left < right) last = rect;
    }
  }
  const tail = surface.lastElementChild?.getBoundingClientRect();
  if (tail && tail.bottom <= bottom + scale && (!last || tail.top > last.bottom)) {
    return { left: Math.max(4, (box.left - outer.left) / scale + 4), top: Math.max(0, (tail.top - outer.top) / scale) };
  }
  return {
    left: Math.max((box.left - outer.left) / scale + 4, Math.min(((last?.right ?? box.left) - outer.left) / scale + 2, (right - outer.left) / scale - 12)),
    top: Math.max((box.top - outer.top) / scale, ((last ? (last.top + last.bottom) / 2 : box.top + 14 * scale) - outer.top) / scale - 8),
  };
}
