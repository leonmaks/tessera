import { expect, it } from 'vitest';
import fc from 'fast-check';
import { basicBlockKind, cycleBasicBlock, resizeBasicBlock, DEFAULT_BASIC_BLOCK_STATE } from '../../apps/web/src/basic-block-presentation.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';

const projection = (text: string) => projectBlockContent({ type: 'doc', schema: 1, content: text.split('\n').map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] })) });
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
