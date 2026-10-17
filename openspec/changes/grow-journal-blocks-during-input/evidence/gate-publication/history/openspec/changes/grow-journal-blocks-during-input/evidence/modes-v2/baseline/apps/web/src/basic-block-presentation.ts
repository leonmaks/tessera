import type { ContentProjection } from './block-content-folding.js';

export interface BasicBlockState { readonly mode: 'line' | 'preview' | 'full'; readonly height: number; }
export const DEFAULT_BASIC_BLOCK_STATE: BasicBlockState = Object.freeze({ mode: 'line', height: 84 });
export function toggleBasicBlockHeight(state: BasicBlockState): BasicBlockState {
  return { ...state, mode: state.mode === 'line' ? 'preview' : 'line' };
}
interface ViewStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; }
const preferenceKey = (graphId: string) => `tessera.basic-blocks.v1:${encodeURIComponent(graphId)}`;
export function readBasicBlockViews(storage: ViewStorage, graphId: string): ReadonlyMap<string, BasicBlockState> {
  const result = new Map<string, BasicBlockState>();
  try {
    const raw: unknown = JSON.parse(storage.getItem(preferenceKey(graphId)) ?? 'null');
    if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== 1 || !('entries' in raw) || !Array.isArray(raw.entries)) return result;
    for (const entry of raw.entries) {
      if (!Array.isArray(entry) || entry.length !== 2) continue;
      const [id, state]: unknown[] = entry;
      if (typeof id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !state || typeof state !== 'object') continue;
      if (!('mode' in state) || typeof state.mode !== 'string' || !['line', 'preview', 'full'].includes(state.mode) || !('height' in state) || typeof state.height !== 'number' || !Number.isFinite(state.height) || state.height < 1 || state.height > 6000) continue;
      result.set(id, { mode: state.mode as BasicBlockState['mode'], height: state.height });
    }
  } catch { /* Optional layout storage cannot block editing. */ }
  return result;
}
export function persistBasicBlockViews(storage: ViewStorage, graphId: string, views: ReadonlyMap<string, BasicBlockState>): void {
  try { storage.setItem(preferenceKey(graphId), JSON.stringify({ version: 1, entries: [...views] })); } catch { /* Keep the in-memory preference. */ }
}
export function basicBlockKind(projection: ContentProjection, overflow: boolean): 'short' | 'long' | 'multiline' | 'invalid' {
  return !projection.valid ? 'invalid' : projection.hasMore ? 'multiline' : overflow ? 'long' : 'short';
}
export function cycleBasicBlock(state: BasicBlockState): BasicBlockState {
  return { ...state, mode: state.mode === 'line' ? 'preview' : state.mode === 'preview' ? 'full' : 'line' };
}
export function resizeBasicBlock(start: number, delta: number, scale: number, minimum: number): BasicBlockState {
  const min = Number.isFinite(minimum) ? Math.min(6000, Math.max(1, minimum)) : 38;
  const height = (Number.isFinite(start) ? start : 84) + (Number.isFinite(delta) ? delta : 0) / (Number.isFinite(scale) && scale > 0 ? scale : 1);
  return { mode: 'preview', height: Math.min(6000, Math.max(min, height)) };
}
