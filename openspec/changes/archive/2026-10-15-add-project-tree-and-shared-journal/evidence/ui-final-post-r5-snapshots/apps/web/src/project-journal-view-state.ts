import { z } from 'zod';
import { validWorkspaceDate, parseRoute } from '@tessera-ts/domain';

export const PROJECT_JOURNAL_VIEW_KEY = 'tessera.project-journal-view.v1';
const date = z.string().refine(validWorkspaceDate);
const filters = z.object({ kind: z.enum(['all', 'note', 'meeting', 'task']), from: date, to: date,
  selectedDate: date, includeDescendants: z.boolean(), withoutProject: z.boolean() });
const fieldAddress=z.string().max(256).refine(value=>{const separator=value.lastIndexOf('/');return z.uuid().safeParse(value.slice(separator+1)).success&&parseRoute(value.slice(0,separator))!==undefined;});
const schema = z.object({ version: z.literal(1), graphId: z.uuid(), expanded: z.array(z.uuid()).max(1000),
  scopes: z.record(z.union([z.literal('general'),z.uuid()]), filters), fields: z.record(fieldAddress, z.boolean()) });
const byteLength=(raw:string)=>new TextEncoder().encode(raw).length;
export type JournalFilters = z.infer<typeof filters>;
export type ProjectJournalViewState = z.infer<typeof schema>;
export function defaultJournalFilters(): JournalFilters {
  const now = new Date(); const year = now.getFullYear();
  return { kind: 'all', from: `${year - 10}-01-01`, to: `${year + 10}-12-31`,
    selectedDate: `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    includeDescendants: false, withoutProject: false };
}
export function readProjectJournalView(storage: Pick<Storage, 'getItem'>, graphId: string): ProjectJournalViewState {
  const fallback: ProjectJournalViewState = { version: 1, graphId, expanded: [], scopes: {}, fields: {} };
  try { const raw = storage.getItem(PROJECT_JOURNAL_VIEW_KEY); if (!raw || raw.length > 65536 || byteLength(raw)>65536) return fallback;
    const parsed = schema.safeParse(JSON.parse(raw)); return parsed.success && parsed.data.graphId === graphId ? parsed.data : fallback;
  } catch { return fallback; }
}
export function persistProjectJournalView(storage: Pick<Storage, 'setItem'>, value: ProjectJournalViewState): boolean {
  try { const raw = JSON.stringify(schema.parse(value)); if (byteLength(raw) > 65536) return false; storage.setItem(PROJECT_JOURNAL_VIEW_KEY, raw); return true; } catch { return false; }
}
