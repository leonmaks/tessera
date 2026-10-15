import { richDocumentSchema } from '@tessera-ts/domain';
import type { RichDocument, RichInlineNode, RichParagraphNode } from '@tessera-ts/domain';

/** Display-only projection. Never use this first row as an editor draft or a graph document. */
export interface ContentProjection {
  readonly firstRow: RichParagraphNode | null;
  readonly text: string;
  readonly hasMore: boolean;
  readonly valid: boolean;
}
function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function readable(value: unknown): string {
  const node = record(value);
  if (!node) return '';
  if (node.type === 'text' && typeof node.text === 'string') return node.text;
  if (node.type === 'hardBreak') return '\n';
  if (Array.isArray(node.content)) {
    const text = node.content.map(readable).join(node.type === 'paragraph' || node.type === 'heading' ? '' : '\n');
    if (text.length > 0) return text;
    if (node.type === 'paragraph' || node.type === 'heading') return '';
  }
  const attrs = record(node.attrs);
  if (typeof attrs?.label === 'string') return attrs.label;
  if (typeof attrs?.asset === 'string') return attrs.asset;
  const labels: Readonly<Record<string, string>> = { image: 'Изображение', attachment: 'Вложение', codeBlock: 'Код', blockquote: 'Цитата', bulletList: 'Список', orderedList: 'Список', table: 'Таблица', columns: 'Колонки', details: 'Содержимое', horizontalRule: 'Разделитель' };
  return typeof node.type === 'string' ? labels[node.type] ?? `Содержимое блока (${node.type})` : 'Содержимое блока';
}
export function projectBlockContent(value: unknown, fallback = ''): ContentProjection {
  const parsed = richDocumentSchema.safeParse(value);
  if (!parsed.success) return { firstRow: null, text: fallback, hasMore: false, valid: false };
  const document = parsed.data as RichDocument;
  const first = document.content[0]!;
  if (first.type !== 'paragraph' && first.type !== 'heading') {
    return { firstRow: null, text: readable(first).split(/[\n\r\u2028\u2029]/u)[0] ?? '', hasMore: true, valid: true };
  }
  const content: RichInlineNode[] = [];
  let text = '', stopped = false, structural = false;
  for (const inline of first.content) {
    if (inline.type === 'hardBreak') { stopped = true; break; }
    if (inline.type !== 'text') structural = true;
    if (inline.type === 'text') {
      const line = inline.text.split(/[\n\r\u2028\u2029]/u)[0]!;
      content.push({ ...inline, text: line }); text += line;
      if (line.length !== inline.text.length) { stopped = true; break; }
    } else {
      // Nontext/opaque inline content becomes an identifiable label, never guessed HTML.
      const label = readable(inline);
      const line = label.split(/[\n\r\u2028\u2029]/u)[0]!;
      text += line; content.push({ type: 'text', text: line });
      if (line.length !== label.length) { stopped = true; break; }
    }
  }
  return { firstRow: { ...first, content }, text, hasMore: document.content.length > 1 || stopped || structural, valid: true };
}
export function contentViewMode(projection: ContentProjection, overflow: boolean, folded: boolean, editing: boolean, max: boolean): {
  foldable: boolean; compact: boolean; indicator: 'arrow-right' | 'chevron-down' | 'chevron-up' | null;
} {
  const foldable = projection.valid && (projection.hasMore || overflow);
  const compact = foldable && folded && !editing && !max;
  return { foldable, compact, indicator: !foldable || editing || max ? null : compact ? projection.hasMore ? 'chevron-down' : 'arrow-right' : 'chevron-up' };
}
export function toggleContentFold(current: ReadonlySet<string>, uuid: string): Set<string> {
  const next = new Set(current);
  if (next.has(uuid)) next.delete(uuid); else next.add(uuid);
  return next;
}


/** Non-authoritative UI write association; identity distinguishes equal-text later saves. */
export interface ContentWriteClaim { readonly content: string }
export function recoverRejectedContent(pending: Map<string, unknown>, writes: Map<string, ContentWriteClaim>, uuid: string, failedDocument: unknown, failedClaim: ContentWriteClaim): void {
  if (!pending.has(uuid)) pending.set(uuid, failedDocument);
  if (writes.get(uuid) === failedClaim) writes.delete(uuid);
}


/** Shipped editor mutations that can run in a keymap without native beforeinput. */
export function contentMutationKey(event: { key: string; code: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }): boolean {
  const mod = event.ctrlKey || event.metaKey;
  if (event.key === 'Backspace' || event.key === 'Delete') return true;
  if (!mod && (event.key === 'Enter' || event.key === 'Tab')) return true;
  if (!mod && !event.altKey && event.key.length === 1) return true;
  if (!mod || event.code === 'KeyP' || event.key === 'Enter' || event.key === 'Tab') return false;
  if (['KeyB', 'KeyI', 'KeyZ', 'KeyY'].includes(event.code)) return true;
  if (event.shiftKey && ['KeyS', 'Digit7', 'Digit8'].includes(event.code)) return true;
  return event.altKey && (/^Digit[0-6]$/u.test(event.code) || ['KeyC', 'Minus'].includes(event.code));
}
