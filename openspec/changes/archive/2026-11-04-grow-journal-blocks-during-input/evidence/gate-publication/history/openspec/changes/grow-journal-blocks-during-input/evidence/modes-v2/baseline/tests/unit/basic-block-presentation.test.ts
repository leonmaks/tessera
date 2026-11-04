import { expect, it } from 'vitest';
import fc from 'fast-check';
import { basicBlockKind, cycleBasicBlock, resizeBasicBlock, DEFAULT_BASIC_BLOCK_STATE } from '../../apps/web/src/basic-block-presentation.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';
import { toggleBasicBlockHeight, readBasicBlockViews, persistBasicBlockViews } from '../../apps/web/src/basic-block-presentation.js';

const projection = (text: string) => projectBlockContent({ type: 'doc', schema: 1, content: text.split('\n').map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] })) });
it('double-click height toggle never overwrites the chosen height', () => {
  fc.assert(fc.property(fc.integer({ min: 38, max: 6000 }), height => {
    const preview = { mode: 'preview' as const, height };
    expect(toggleBasicBlockHeight(preview)).toEqual({ mode: 'line', height });
    expect(toggleBasicBlockHeight(toggleBasicBlockHeight(preview))).toEqual(preview);
    expect(toggleBasicBlockHeight({ mode: 'full', height })).toEqual({ mode: 'line', height });
  }), { seed: 20261017, numRuns: 100 });
});
it('persists only validated graph-scoped presentation and survives broken storage', () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const uuid = '11111111-1111-4111-8111-111111111111';
  const views = new Map([[uuid, { mode: 'preview' as const, height: 173 }]]);
  persistBasicBlockViews(storage, 'graph-a', views);
  expect(readBasicBlockViews(storage, 'graph-a')).toEqual(views);
  expect(readBasicBlockViews(storage, 'graph-b').size).toBe(0);
  const key = [...values.keys()][0]!;
  for (const raw of ['{bad', 'null', '{"version":99}', JSON.stringify({ version: 1, entries: [[uuid, { mode: ['line'], height: 100 }]] }), JSON.stringify({ version: 1, entries: [[uuid, { mode: 'preview', height: -1 }], ['bad-id', { mode: 'full', height: 99 }]] })]) {
    values.set(key, raw); expect(readBasicBlockViews(storage, 'graph-a').size).toBe(0);
  }
  const denied = { getItem: () => { throw Error('denied'); }, setItem: () => { throw Error('denied'); } };
  expect(readBasicBlockViews(denied, 'graph-a').size).toBe(0);
  expect(() => persistBasicBlockViews(denied, 'graph-a', views)).not.toThrow();
});
it('separates logical lines from layout overflow and rejects clipping invalid content', () => {
  expect(basicBlockKind(projection('Short'), false)).toBe('short');
  expect(basicBlockKind(projection('Long'), true)).toBe('long');
  expect(basicBlockKind(projection('First\nSecond'), true)).toBe('multiline');
  expect(basicBlockKind(projectBlockContent(null, 'Recoverable'), true)).toBe('invalid');
});
it('cycles line, chosen preview, full and line without losing chosen height', () => {
  expect(DEFAULT_BASIC_BLOCK_STATE).toEqual({ mode: 'line', height: 84 });
  const line = { mode: 'line' as const, height: 173 };
  const preview = cycleBasicBlock(line), full = cycleBasicBlock(preview);
  expect(preview).toEqual({ mode: 'preview', height: 173 });
  expect(full).toEqual({ mode: 'full', height: 173 });
  expect(cycleBasicBlock(full)).toEqual(line);
  expect(line.mode).toBe('line');
});
it('converts rendered pointer distance into bounded CSS height', () => {
  expect(resizeBasicBlock(84, 130, 1.3, 38)).toEqual({ mode: 'preview', height: 184 });
  expect(resizeBasicBlock(84, -1000, 1.3, 38).height).toBe(38);
  expect(resizeBasicBlock(84, 100000, 1, 38).height).toBe(6000);
  for (const bad of [NaN, Infinity, -Infinity]) expect(Number.isFinite(resizeBasicBlock(bad, bad, bad, bad).height)).toBe(true);
});
it('keeps arbitrary geometry finite and obeys the scale invariant', () => {
  fc.assert(fc.property(fc.integer({ min: 40, max: 1000 }), fc.integer({ min: -2000, max: 2000 }), fc.double({ min: .25, max: 4, noNaN: true }), (height, delta, scale) => {
    const a = resizeBasicBlock(height, delta, 1, 38);
    const b = resizeBasicBlock(height, delta * scale, scale, 38);
    expect(b.height).toBeCloseTo(a.height, 8);
    expect(b.height).toBeGreaterThanOrEqual(38);
    expect(b.height).toBeLessThanOrEqual(6000);
  }), { seed: 20261014, numRuns: 200 });
});
