import { parseRoute } from '@tessera-ts/domain';
import { z } from 'zod';
import { sectionForPath, sectionRoot, type SectionId } from './workspace-sections.js';

export const WORKSPACE_KEY = 'tessera.workspace.v1';
export interface SectionViewState {
  readonly href: string;
  readonly mainScrollY: number;
  readonly navigatorScrollY: number;
  readonly expandedNodeIds: readonly string[];
  readonly selectedEntityId: string | null;
}
export interface WorkspaceViewState {
  readonly version: 1;
  readonly activeSection: SectionId;
  readonly sections: Partial<Record<SectionId, SectionViewState>>;
}
const section = z.enum(['journal', 'projects', 'knowledge']);
const nodeKey = z.string().max(128).refine(key => z.uuid().safeParse(key).success || /^[a-z][a-z0-9-]*:[a-zA-Z0-9-]+$/.test(key));
const view = z.object({
  href: z.string().max(256),
  mainScrollY: z.number().finite().nonnegative(),
  navigatorScrollY: z.number().finite().nonnegative(),
  expandedNodeIds: z.array(nodeKey).max(128),
  selectedEntityId: z.uuid().nullable(),
});
const schema = z.object({ version: z.literal(1), activeSection: section, sections: z.object({ journal: view.optional(), projects: view.optional(), knowledge: view.optional() }) });
const bytes = (value: string) => new TextEncoder().encode(value).byteLength;
export function decodeWorkspaceViewState(input: unknown): WorkspaceViewState | null {
  try {
    const result = schema.safeParse(input);
    if (!result.success || bytes(JSON.stringify(result.data)) > 16384) return null;
    const sections: Partial<Record<SectionId, SectionViewState>> = {};
    for (const id of ['journal', 'projects', 'knowledge'] as const) {
      const value = result.data.sections[id];
      if (!value) continue;
      const route = parseRoute(value.href);
      if (!route || route.kind === 'settings' || sectionForPath(value.href) !== id) return null;
      sections[id] = value;
    }
    return { version: 1, activeSection: result.data.activeSection, sections };
  } catch { return null; }
}
export function encodeWorkspaceViewState(value: WorkspaceViewState): string {
  const sections: Partial<Record<SectionId, SectionViewState>> = {};
  for (const id of ['journal', 'projects', 'knowledge'] as const) {
    const source = value.sections[id];
    if (source) sections[id] = { href: source.href, mainScrollY: source.mainScrollY, navigatorScrollY: source.navigatorScrollY, selectedEntityId: source.selectedEntityId, expandedNodeIds: source.expandedNodeIds.filter(key => nodeKey.safeParse(key).success).slice(-128) };
  }
  const payload = { version: 1 as const, activeSection: value.activeSection, sections };
  while (bytes(JSON.stringify(payload)) > 16384) {
    const largest = Object.values(sections).sort((a, b) => b.expandedNodeIds.length - a.expandedNodeIds.length)[0];
    if (!largest?.expandedNodeIds.length) break;
    const id = (Object.keys(sections) as SectionId[]).find(key => sections[key] === largest)!;
    sections[id] = { ...largest, expandedNodeIds: largest.expandedNodeIds.slice(1) };
  }
  return JSON.stringify(decodeWorkspaceViewState(payload) ?? { version: 1, activeSection: 'journal', sections: {} });
}
export function persistWorkspaceViewState(storage: Pick<Storage, 'setItem'>, value: WorkspaceViewState): boolean {
  try { storage.setItem(WORKSPACE_KEY, encodeWorkspaceViewState(value)); return true; } catch { return false; }
}
export function resolveWorkspaceTarget(section: SectionId, remembered: string | undefined, pages: readonly { uuid: string; journalDate?: string | undefined }[]): string {
  if (!remembered) return sectionRoot(section);
  const route = parseRoute(remembered);
  if (!route || route.kind === 'settings' || sectionForPath(remembered) !== section) return sectionRoot(section);
  if (route.kind === 'page' && !pages.some(page => page.uuid === route.uuid && page.journalDate === undefined)) return sectionRoot(section);
  if ((route.kind === 'project' || route.kind === 'project-journal' || route.kind === 'event') && !pages.some(page => page.uuid === route.uuid)) return sectionRoot(section);
  if (route.kind === 'project-event' && (!pages.some(page => page.uuid === route.projectUuid) || !pages.some(page => page.uuid === route.uuid))) return sectionRoot(section);
  if (route.kind === 'journal-day' && !pages.some(page => page.journalDate === route.date)) return sectionRoot(section);
  return remembered;
}
