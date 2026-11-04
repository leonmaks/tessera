import type { ContentProjection } from './block-content-folding.js';

export interface BasicBlockState { readonly mode: 'line' | 'preview' | 'full'; readonly height: number; }
export const DEFAULT_BASIC_BLOCK_STATE: BasicBlockState = Object.freeze({ mode: 'line', height: 84 });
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
