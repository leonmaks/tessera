import { expect, it } from 'vitest';
import { trustedRenderer, markdownDownloadOptions, closeAfterFlush, sanitizeWindowBounds } from '../../packages/desktop-cli-runtime/src/desktop-policy.js';

// Red baseline for add-autosave-session-restore-zoom (tasks 1.2): desktop-policy.ts gains
// closeAfterFlush and sanitizeWindowBounds; neither exists yet, so this file MUST fail because the
// two named exports cannot be resolved — never because an assertion was softened.
// Pinned contract choices: no rounding of stored bounds (a fractional coordinate is rejected, not
// snapped); the magnitude limit is inclusive at exactly 100000 and the size floors are inclusive at
// width 700 / height 500.

const bounds = (x: unknown, y: unknown, width: unknown, height: unknown) => ({ x, y, width, height });

it('close policy is a total synchronous function of the flush outcome, with no dialog branch', () => {
  expect(typeof closeAfterFlush).toBe('function');
  // arity one: the only input is whether every pending draft was acknowledged by the graph, so a
  // save/cancel/discard answer has nothing to feed.
  expect(closeAfterFlush.length).toBe(1);
  expect(closeAfterFlush(true)).toBe(true);
  expect(closeAfterFlush(false)).toBe(false);
});

it('close policy keeps the window open when a draft was not acknowledged', () => {
  expect(closeAfterFlush(true)).toBe(true);
  expect(closeAfterFlush(false)).toBe(false);
  expect(closeAfterFlush(false)).not.toBe(closeAfterFlush(true));
});

it('accepts honest window bounds including the inclusive limits', () => {
  expect(sanitizeWindowBounds(bounds(120, 80, 1280, 860))).toEqual(bounds(120, 80, 1280, 860));
  expect(sanitizeWindowBounds(bounds(0, 0, 700, 500))).toEqual(bounds(0, 0, 700, 500));
  expect(sanitizeWindowBounds(bounds(-1920, -1080, 700, 500))).toEqual(bounds(-1920, -1080, 700, 500));
  expect(sanitizeWindowBounds(bounds(100000, -100000, 100000, 100000))).toEqual(bounds(100000, -100000, 100000, 100000));
});

it('rejects bounds below the usable minimum size', () => {
  expect(sanitizeWindowBounds(bounds(0, 0, 699, 600))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 800, 499))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 0, 0))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, -1280, -860))).toBeUndefined();
});

it('rejects coordinates outside the magnitude limit', () => {
  expect(sanitizeWindowBounds(bounds(100001, 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(-100001, 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 100001, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 100001, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 1280, 100001))).toBeUndefined();
});

it('rejects non-integer, non-finite and non-numeric members instead of rounding them', () => {
  expect(sanitizeWindowBounds(bounds(0.5, 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 12.25, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 1280.5, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, 1280, Number.NaN))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(Number.POSITIVE_INFINITY, 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(0, 0, Number.POSITIVE_INFINITY, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds('0', 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(null, 0, 1280, 860))).toBeUndefined();
  expect(sanitizeWindowBounds(bounds(true, 0, 1280, 860))).toBeUndefined();
});

it('rejects anything that is not a plain four-field bounds object', () => {
  const valid = bounds(120, 80, 1280, 860);
  for (const field of ['x', 'y', 'width', 'height']) {
    const missing: Record<string, unknown> = { ...valid };
    delete missing[field];
    expect(sanitizeWindowBounds(missing)).toBeUndefined();
  }
  for (const junk of [undefined, null, true, 1280, 'bounds', [], [120, 80, 1280, 860], () => bounds(1, 2, 3, 4)]) {
    expect(sanitizeWindowBounds(junk)).toBeUndefined();
  }
  expect(sanitizeWindowBounds({ ...valid, x: undefined })).toBeUndefined();
});

it('survives a JSON storage round trip unchanged and stays inert on the JSON garbage it may meet', () => {
  const stored = JSON.parse(JSON.stringify({ x: -10, y: 20, width: 1024, height: 768 }));
  expect(sanitizeWindowBounds(stored)).toEqual({ x: -10, y: 20, width: 1024, height: 768 });
  for (const junk of [undefined, null, '"bounds"', 0, { x: 'NaN' }]) expect(sanitizeWindowBounds(junk)).toBeUndefined();
});

it('keeps the existing renderer and export policies exported beside the new ones', () => {
  expect(trustedRenderer('tessera://app/index.html', true)).toBe(true);
  expect(trustedRenderer('https://app/', true)).toBe(false);
  expect(markdownDownloadOptions('note.md', 'blob:tessera://app/uuid', true)?.defaultPath).toBe('note.md');
});
