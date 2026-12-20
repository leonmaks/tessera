import { PARAGRAPH_SEPARATOR } from '@tessera-ts/domain';
import type { RichEmptyRowCaret,RichTableCaret } from '@tessera-ts/editor-ui';

type PointCaret = { readonly node: Node; readonly offset: number };
interface PointCaretHost {
  caretRangeFromPoint?(x: number, y: number): { readonly startContainer: Node; readonly startOffset: number } | null;
  caretPositionFromPoint?(x: number, y: number): { readonly offsetNode: Node; readonly offset: number } | null;
}
export type ReaderCaretHit = { readonly offset: number | undefined; readonly emptyRow: RichEmptyRowCaret | undefined; readonly tableCell?:RichTableCaret };

function nativePoint(owner: Document, x: number, y: number): PointCaret | undefined {
  const host = owner as unknown as PointCaretHost;
  const range = host.caretRangeFromPoint?.(x, y);
  if (range) return { node: range.startContainer, offset: range.startOffset };
  const position = host.caretPositionFromPoint?.(x, y);
  return position ? { node: position.offsetNode, offset: position.offset } : undefined;
}

function markedEmptyRow(surface: HTMLElement, x: number, y: number): RichEmptyRowCaret | undefined {
  const owner = surface.ownerDocument;
  const row = owner.elementFromPoint(x, y)?.closest<HTMLElement>('[data-rich-empty-caret-row]');
  if (!row || !surface.contains(row)) return undefined;
  const match = /^(\d+(?:\.\d+)*|)\|(summary|\d+)$/.exec(row.dataset.richEmptyCaretRow ?? '');
  if (!match) return undefined;
  const walker = owner.createTreeWalker(row, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, node =>
    node instanceof Text || node instanceof HTMLBRElement ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP);
  let offset = 0;
  let atLineStart = true;
  let nearestOffset: number | undefined;
  let distance = Infinity;
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node instanceof Text) {
      offset += node.length;
      if (node.length > 0) atLineStart = false;
    } else if (node instanceof HTMLBRElement) {
      if (atLineStart) {
        const rectangle = node.getBoundingClientRect();
        const lineHeight = Number.parseFloat(owner.defaultView?.getComputedStyle(node).lineHeight ?? '');
        const halfLine = (Number.isFinite(lineHeight) ? lineHeight * (node.currentCSSZoom ?? 1) : rectangle.height) / 2;
        const delta = Math.abs(y - rectangle.top - rectangle.height / 2);
        if (rectangle.height > 0 && delta < halfLine && delta < distance) {
          distance = delta;
          nearestOffset = offset;
        }
      }
      if (!node.hasAttribute('data-rich-read-line-end')) offset++;
      atLineStart = true;
    }
  }
  return nearestOffset === undefined ? undefined :
    { sectionPath: match[1]!, row: match[2] === 'summary' ? 'summary' : Number(match[2]), offset: nearestOffset };
}

function plainEmptyRow(surface: HTMLElement, point: PointCaret): RichEmptyRowCaret | undefined {
  if (!(point.node instanceof Text) || surface.firstChild !== point.node || surface.childNodes.length !== 1) return undefined;
  const { data } = point.node;
  const { offset } = point;
  const lineEnd = (value: string | undefined) => value === '\n' || value === PARAGRAPH_SEPARATOR;
  if (offset > 0 && !lineEnd(data[offset - 1]) || offset < data.length && !lineEnd(data[offset])) return undefined;
  const paragraphs = data.slice(0, offset).split(PARAGRAPH_SEPARATOR);
  return { sectionPath: '', row: paragraphs.length - 1, offset: paragraphs.at(-1)!.length };
}

function logicalOffset(surface: HTMLElement, point: PointCaret): number | undefined {
  const walker = surface.ownerDocument.createTreeWalker(surface, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, node => {
    const logical = node.nodeType === Node.TEXT_NODE || node instanceof HTMLBRElement && !node.hasAttribute('data-rich-read-line-end');
    return logical ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
  });
  let before = 0;
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node === point.node) return before + point.offset;
    before += node.nodeType === Node.TEXT_NODE ? (node as Text).data.length : 1;
  }
  return undefined;
}

/** Keep the legacy numeric offset as a fallback for hits outside supported empty rows. */
export function readerCaretAtPoint(surface: HTMLElement, x: number, y: number): ReaderCaretHit {
  const point = nativePoint(surface.ownerDocument, x, y);
  const valid = point && surface.contains(point.node) ? point : undefined;
  const hit=surface.ownerDocument.elementFromPoint(x,y),cell=hit?.closest<HTMLElement>('[data-rich-table-cell]');
  if(cell&&surface.contains(cell)){
    const coordinates=cell.dataset.richTableCell?.split(':').map(Number);
    const row=hit?.closest<HTMLElement>('[data-rich-table-inner-path]')??cell.querySelector<HTMLElement>('[data-rich-table-inner-path]');
    const path=row?.dataset.richTableInnerPath?.split('-').map(Number);
    if(coordinates?.length===3&&path?.length&&coordinates.every(Number.isSafeInteger)&&path.every(Number.isSafeInteger))return{offset:undefined,emptyRow:undefined,tableCell:{table:coordinates[0]!,row:coordinates[1]!,column:coordinates[2]!,path,offset:valid&&row?.contains(valid.node)?logicalOffset(row,valid)??0:0}};
  }
  return {
    offset: valid ? logicalOffset(surface, valid) : undefined,
    emptyRow: markedEmptyRow(surface, x, y) ?? (valid ? plainEmptyRow(surface, valid) : undefined),
  };
}
