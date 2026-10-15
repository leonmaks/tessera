import { expect, it } from 'vitest';
import { trustedRenderer, markdownDownloadOptions, closeAfterFlush, sanitizeWindowBounds } from '../../packages/desktop-cli-runtime/src/desktop-policy.js';

it('workspace roots use the same closed desktop trust grammar', () => {
  for (const path of ['/projects', '/knowledge']) {
    expect(trustedRenderer(`tessera://app${path}`, true)).toBe(true);
    // The established desktop trust policy ignores fragments; parseRoute still accepts paths only.
    expect(trustedRenderer(`tessera://app${path}#fragment`, true)).toBe(true);
    for (const suffix of ['/extra', '?next=evil', '%2f']) expect(trustedRenderer(`tessera://app${path}${suffix}`, true)).toBe(false);
  }
});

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

// Red baseline for add-journal-and-pages-navigation (tasks 1.2): trustedRenderer must trust exactly
// the closed route table of design D2 and nothing wider. Every acceptance is paired with the
// malformed spelling beside it, because a prefix rule would pass the whole left column while also
// handing the shell a catch-all document. The two expectations above and the `index.html#page`
// expectation in desktop-lifecycle.test.ts stay as they are — the route is never derived from a
// fragment, so the fragment policy is unchanged rather than widened.
const routedUuid = '018f3c2e-7b9a-7a51-9c6f-4f7bd2f3c1aa';

it('trusts every first-party route address of the closed table', () => {
  expect(trustedRenderer('tessera://app/', true)).toBe(true);
  expect(trustedRenderer('tessera://app/journal', true)).toBe(true);
  expect(trustedRenderer('tessera://app/journal/2026-10-26', true)).toBe(true);
  expect(trustedRenderer('tessera://app/pages', true)).toBe(true);
  expect(trustedRenderer(`tessera://app/pages/${routedUuid}`, true)).toBe(true);
});

it('refuses malformed routes beside each accepted shape', () => {
  expect(trustedRenderer('tessera://app/journal/2026-1-5', true)).toBe(false);
  expect(trustedRenderer('tessera://app/journal/2026-13-45', true)).toBe(false);
  expect(trustedRenderer('tessera://app/journal/2026-10-26/extra', true)).toBe(false);
  expect(trustedRenderer('tessera://app/pages/x', true)).toBe(false);
  expect(trustedRenderer('tessera://app/pages/not-a-uuid', true)).toBe(false);
  expect(trustedRenderer('tessera://app/Journal', true)).toBe(false);
  expect(trustedRenderer('tessera://app/journal/../etc', true)).toBe(false);
});

it('keeps query strings, foreign origins and non-main frames refused on a route address', () => {
  expect(trustedRenderer('tessera://app/index.html?next=//evil', true)).toBe(false);
  expect(trustedRenderer('tessera://app/journal/2026-10-26?next=//evil', true)).toBe(false);
  expect(trustedRenderer('https://app/journal', true)).toBe(false);
  expect(trustedRenderer('tessera://app.evil/journal', true)).toBe(false);
  expect(trustedRenderer('tessera://evil@app/journal', true)).toBe(false);
  expect(trustedRenderer('tessera://app:80/journal', true)).toBe(false);
  expect(trustedRenderer('tessera://app/journal/2026-10-26', false)).toBe(false);
});

it('PJ37 trusts literal project and event routes through the shared grammar', () => {
  for (const path of [`/projects/${routedUuid}`, `/projects/${routedUuid}/journal`,
    `/projects/${routedUuid}/journal/${routedUuid}`, `/events/${routedUuid}`]) {
    expect(trustedRenderer(`tessera://app${path}`, true)).toBe(true);
    expect(trustedRenderer(`tessera://app${path}?next=evil`, true)).toBe(false);
    expect(trustedRenderer(`tessera://evil${path}`, true)).toBe(false);
    expect(trustedRenderer(`tessera://app${path}`, false)).toBe(false);
  }
});

