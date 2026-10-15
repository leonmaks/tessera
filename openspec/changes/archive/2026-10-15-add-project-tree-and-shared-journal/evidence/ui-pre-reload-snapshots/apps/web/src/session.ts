// D3 (add-autosave-session-restore-zoom): the session snapshot is view state outside the graph.
// This module is a pure codec — it never touches localStorage, the graph client or the DOM, so
// every shape decision is pinned by tests/unit/session-codec.test.ts and tests/property.
import { decodeWorkspaceOperations, restoreWorkspaceDrafts } from './capture-intents.js';
import type { CaptureRestoreContext } from './capture-intents.js';
export { acknowledgeWorkspaceOperation, persistSession } from './capture-intents.js';

export interface SessionFocus {
  uuid: string;
  offset: number;
}

export interface SessionDraft {
  uuid: string;
  document: unknown;
}

export interface SessionPayload {
  version: 1;
  pageId: string | null;
  collapsed: string[];
  foldedBlocks?: string[];
  selected: string[];
  maxBlock: string | null;
  scrollY: number;
  focus: SessionFocus | null;
  drafts: SessionDraft[];
  /** Storage is an untrusted boundary; the codec validates envelopes before authorization. */
  pendingWorkspaceOperations?: unknown[];
  recoveryDraftUuids?: string[];
}

export const SESSION_KEY = 'tessera.session.v1';

export function encodeSession(payload: SessionPayload): string {
  return JSON.stringify(payload);
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(entry => typeof entry === 'string');

// decodeSession takes the ALREADY-PARSED storage shape (pinned contract (1) in the unit tests):
// a storage reader owns JSON.parse, so handing the codec raw JSON text is malformed input.
export function decodeSession(raw: unknown): SessionPayload | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) return null;
  if (!(value.pageId === null || typeof value.pageId === 'string')) return null;
  if (!isStringArray(value.collapsed) || !isStringArray(value.selected)) return null;
  if (value.foldedBlocks !== undefined && !isStringArray(value.foldedBlocks)) return null;
  if (value.recoveryDraftUuids !== undefined && !isStringArray(value.recoveryDraftUuids)) return null;
  if (!(value.maxBlock === null || typeof value.maxBlock === 'string')) return null;
  const scrollY = value.scrollY;
  if (typeof scrollY !== 'number' || !Number.isFinite(scrollY) || scrollY < 0) return null;
  const focusRaw = value.focus;
  let focus: SessionFocus | null = null;
  if (focusRaw !== null) {
    if (typeof focusRaw !== 'object' || focusRaw === null) return null;
    const { uuid, offset } = focusRaw as Record<string, unknown>;
    if (typeof uuid !== 'string') return null;
    if (typeof offset !== 'number' || !Number.isFinite(offset) || offset < 0) return null;
    focus = { uuid, offset };
  }
  if (!Array.isArray(value.drafts)) return null;
  const drafts: SessionDraft[] = [];
  for (const entry of value.drafts) {
    if (typeof entry !== 'object' || entry === null) return null;
    const { uuid, document } = entry as Record<string, unknown>;
    if (typeof uuid !== 'string') return null;
    drafts.push({ uuid, document });
  }
  return {
    version: 1,
    pageId: value.pageId as string | null,
    collapsed: [...(value.collapsed as string[])],
    ...(value.foldedBlocks !== undefined ? { foldedBlocks: [...(value.foldedBlocks as string[])] } : {}),
    selected: [...(value.selected as string[])],
    maxBlock: value.maxBlock as string | null,
    scrollY,
    focus,
    drafts,
    ...(value.pendingWorkspaceOperations !== undefined ? decodeWorkspaceOperations(value.pendingWorkspaceOperations, drafts.map(draft => draft.uuid)) : {}),
    ...(value.recoveryDraftUuids !== undefined ? { recoveryDraftUuids: [...new Set([...(value.recoveryDraftUuids as string[]), ...(value.pendingWorkspaceOperations !== undefined ? decodeWorkspaceOperations(value.pendingWorkspaceOperations, drafts.map(draft => draft.uuid)).recoveryDraftUuids ?? [] : [])])] } : {})
  };
}

// filterSession degrades a stored snapshot against the live graph: entities another client
// deleted are dropped silently (never an error dialog), order survives and the reading position
// is kept because the scroll offset does not name an entity.
export function filterSession(
  payload: SessionPayload,
  live: { pages: ReadonlySet<string>; blocks: ReadonlySet<string> },
  context?: CaptureRestoreContext
): SessionPayload {
  const restored = restoreWorkspaceDrafts(payload, live, context);
  return {
    version: payload.version,
    pageId: payload.pageId !== null && live.pages.has(payload.pageId) ? payload.pageId : null,
    collapsed: payload.collapsed.filter(uuid => live.blocks.has(uuid)),
    ...(payload.foldedBlocks !== undefined ? { foldedBlocks: payload.foldedBlocks.filter(uuid => live.blocks.has(uuid)) } : {}),
    selected: payload.selected.filter(uuid => live.blocks.has(uuid)),
    maxBlock: payload.maxBlock !== null && live.blocks.has(payload.maxBlock) ? payload.maxBlock : null,
    scrollY: payload.scrollY,
    focus: payload.focus !== null && restored.allowedFocus.has(payload.focus.uuid) ? { ...payload.focus } : null,
    drafts: restored.drafts,
    ...(payload.pendingWorkspaceOperations !== undefined ? { pendingWorkspaceOperations: payload.pendingWorkspaceOperations } : {}),
    ...(restored.recoveryDraftUuids !== undefined ? { recoveryDraftUuids: restored.recoveryDraftUuids } : {})
  };
}
