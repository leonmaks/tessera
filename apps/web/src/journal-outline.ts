import { hrefFor, parseRoute, type EditorSnapshot } from '@tessera-ts/domain';
import { z } from 'zod';
import type { JournalTab } from './journal-tabs.js';

type JournalTabState = { ids: readonly string[]; active?: string | undefined };
const journalTabStateSchema = z.object({
  version: z.literal(1),
  ids: z.array(z.string()),
  active: z.string().optional(),
});
const journalTabKey = (graphId: string) => 'tessera.journal-tabs.v1.' + graphId;
const uuid = z.uuid();

export function readJournalTabState(storage: Pick<Storage, 'getItem'>, graphId: string): JournalTabState | undefined {
  try {
    const stored = journalTabStateSchema.safeParse(JSON.parse(storage.getItem(journalTabKey(graphId)) ?? 'null'));
    if (!stored.success) return undefined;
    const ids = [...new Set(stored.data.ids.filter(id =>
      (id.length === 10 && parseRoute(hrefFor({ kind: 'journal-day', date: id }))?.kind === 'journal-day') ||
      uuid.safeParse(id).success,
    ))];
    if (stored.data.ids.length > 0 && ids.length === 0) return undefined;
    const active = stored.data.active;
    return active && ids.includes(active) ? { ids, active } : { ids };
  } catch {
    return undefined;
  }
}

export function persistJournalTabState(storage: Pick<Storage, 'setItem'>, graphId: string, value: JournalTabState): void {
  try {
    storage.setItem(journalTabKey(graphId), JSON.stringify({ version: 1, ids: value.ids, active: value.active }));
  } catch { /* Optional view state is kept in memory when storage is unavailable. */ }
}

export function resolveJournalTabs(ids: readonly string[], pages: EditorSnapshot['pages'], blocks: EditorSnapshot['blocks']): JournalTab[] {
  const dateByPage = new Map(pages.flatMap(page => page.journalDate ? [[page.uuid, page.journalDate] as const] : []));
  const days = new Set(dateByPage.values());
  const blockById = new Map(blocks.map(block => [block.uuid, block]));
  return ids.flatMap((id): JournalTab[] => {
    if (days.has(id)) return [{ id, date: id, label: id }];
    const block = blockById.get(id);
    const date = block && dateByPage.get(block.page);
    if (!block || !date) return [];
    const fallback = block.metadata?.kind === 'meeting' ? 'Встреча' : block.metadata?.kind === 'task' ? 'Задача' : 'Заметка';
    const label = block.content.trim().split(/\r?\n/, 1)[0]?.slice(0, 60) || fallback;
    return [{ id, date, label }];
  });
}

export function journalPath(blocks: readonly {uuid:string; parent:string}[], target?: string): string[] {
  const parents = new Map(blocks.map(block => [block.uuid, block.parent]));
  const seen = new Set<string>();
  while (target && parents.has(target)) {
    if (seen.has(target)) return [];
    seen.add(target);
    target = parents.get(target);
  }
  return [...seen].reverse();
}

export function appendTab(tabs: readonly string[], key: string): readonly string[] {
  return tabs.includes(key) ? tabs : [...tabs,key];
}

export function connector(x:number,y:number,childX:number,childY:number) {
  return `M${x} ${y+4} V${childY-8} a8 8 0 0 0 8 8 H${childX-8}`;
}
