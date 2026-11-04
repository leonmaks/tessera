import type { ContentProjection } from './block-content-folding.js';

export interface BasicBlockState { readonly mode: 'auto' | 'fixed'; readonly height: number; }
export const DEFAULT_BASIC_BLOCK_STATE: BasicBlockState = Object.freeze({ mode: 'auto', height: 84 });
export function toggleBasicBlockHeight(state: BasicBlockState): BasicBlockState {
  return { ...state, mode: state.mode === 'auto' ? 'fixed' : 'auto' };
}
export function basicBlockMode(state: BasicBlockState, editing: boolean, revealed: boolean): 'line' | 'preview' | 'full' {
  return revealed || (state.mode === 'auto' && editing) ? 'full' : state.mode === 'auto' ? 'line' : 'preview';
}
interface ViewStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; }
const preferenceKey = (graphId: string, version = 2) => `tessera.basic-blocks.v${version}:${encodeURIComponent(graphId)}`;
export function readBasicBlockViews(storage: ViewStorage, graphId: string): ReadonlyMap<string, BasicBlockState> {
  const result = new Map<string, BasicBlockState>();
  try {
    const current = storage.getItem(preferenceKey(graphId)), version = current === null ? 1 : 2;
    const raw: unknown = JSON.parse(current ?? storage.getItem(preferenceKey(graphId, 1)) ?? 'null');
    if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== version || !('entries' in raw) || !Array.isArray(raw.entries)) return result;
    for (const entry of raw.entries) {
      if (!Array.isArray(entry) || entry.length !== 2) continue;
      const [id, state]: unknown[] = entry;
      if (typeof id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !state || typeof state !== 'object') continue;
      if (!('mode' in state) || typeof state.mode !== 'string' || !('height' in state) || typeof state.height !== 'number' || !Number.isFinite(state.height) || state.height < 1 || state.height > 6000) continue;
      const mode = version === 1 ? state.mode === 'line' ? 'auto' : ['preview','full'].includes(state.mode) ? 'fixed' : undefined : state.mode === 'auto' || state.mode === 'fixed' ? state.mode : undefined;
      if (mode) result.set(id, { mode, height: state.height });
    }
  } catch { /* Optional layout storage cannot block editing. */ }
  return result;
}
export function persistBasicBlockViews(storage: ViewStorage, graphId: string, views: ReadonlyMap<string, BasicBlockState>): void {
  try { storage.setItem(preferenceKey(graphId), JSON.stringify({ version: 2, entries: [...views] })); } catch { /* Keep the in-memory preference. */ }
}
export function basicBlockKind(projection: ContentProjection, overflow: boolean): 'short' | 'long' | 'multiline' | 'invalid' {
  return !projection.valid ? 'invalid' : projection.hasMore ? 'multiline' : overflow ? 'long' : 'short';
}
export function resizeBasicBlock(start: number, delta: number, scale: number, minimum: number): BasicBlockState {
  const min = Number.isFinite(minimum) ? Math.min(6000, Math.max(1, minimum)) : 38;
  const height = (Number.isFinite(start) ? start : 84) + (Number.isFinite(delta) ? delta : 0) / (Number.isFinite(scale) && scale > 0 ? scale : 1);
  return { mode: 'fixed', height: Math.min(6000, Math.max(min, height)) };
}
