import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { encodeSession, decodeSession, filterSession } from "../../apps/web/src/session.js";
import type { SessionPayload } from "../../apps/web/src/session.js";
import { ZOOM_MIN, ZOOM_MAX, clampZoom, nextZoom, decodeSettings, encodeSettings } from "../../apps/web/src/settings.js";
import { JOURNAL_DATE_FORMATS, DEFAULT_JOURNAL_DATE_FORMAT, isJournalDateFormat } from "../../apps/web/src/journal-date-format.js";

// Red baseline for add-autosave-session-restore-zoom (tasks 1.3): apps/web/src/session.ts and
// apps/web/src/settings.ts do not exist yet, so this suite MUST fail on module resolution — the
// invariants below are structural guarantees, not aspirations, and none of them may be relaxed later.
// Pinned contract (same pin as tests/unit/session-codec.test.ts): decodeSession takes the ALREADY
// PARSED storage shape, so the round trip goes through the JSON text the shell actually stores.

const GRID_EPSILON = 1e-9;
const onGrid = (value: number): boolean => Math.abs(value * 10 - Math.round(value * 10)) < GRID_EPSILON;

/** A draft body is opaque to the session codec: any JSON-compatible value must survive verbatim. */
const jsonScalar = fc.oneof(fc.string({ maxLength: 8 }), fc.boolean(), fc.integer({ min: -1000, max: 1000 }), fc.constant(null));

const jsonDocument: fc.Arbitrary<unknown> = fc.letrec((tie) => ({
  value: fc.oneof(
    { depthSize: "small" },
    jsonScalar,
    fc.array(tie("value"), { maxLength: 3 }),
    fc.dictionary(fc.constantFrom("type", "text", "content", "attrs", "marks", "level"), tie("value")),
  ),
})).value;

/** One small id pool, so a generated snapshot legitimately refers to entities the live graph lacks. */
const pageIds = ["page-a", "page-b", "page-c", "gone"];
const blockIds = ["b1", "b2", "b3", "b4", "b5", "gone"];
const pageId = fc.constantFrom(...pageIds);
const blockId = fc.constantFrom(...blockIds);

const sessionPayload: fc.Arbitrary<SessionPayload> = fc.record({
  version: fc.constant(1 as const),
  pageId: fc.option(pageId, { nil: null }),
  collapsed: fc.array(blockId, { maxLength: 4 }),
  selected: fc.array(blockId, { maxLength: 4 }),
  maxBlock: fc.option(blockId, { nil: null }),
  scrollY: fc.nat({ max: 100000 }),
  focus: fc.option(fc.record({ uuid: blockId, offset: fc.nat({ max: 400 }) }), { nil: null }),
  drafts: fc.array(fc.record({ uuid: blockId, document: jsonDocument }), { maxLength: 3 }),
});

const liveGraph: fc.Arbitrary<{ pages: ReadonlySet<string>; blocks: ReadonlySet<string> }> = fc
  .tuple(fc.array(pageId, { maxLength: 4 }), fc.array(blockId, { maxLength: 6 }))
  .map(([pages, blocks]) => ({ pages: new Set(pages), blocks: new Set(blocks) }));

describe("session codec invariants (design D3)", () => {
  it("round-trips every payload through the stored JSON text unchanged", () => {
    fc.assert(fc.property(sessionPayload, (payload) => {
      const raw = encodeSession(payload);
      expect(typeof raw).toBe("string");
      expect(decodeSession(JSON.parse(raw))).toEqual(payload);
    }));
  });

  it("filters the snapshot down to entities the live graph still has, keeping order and payloads", () => {
    fc.assert(fc.property(sessionPayload, liveGraph, (payload, live) => {
      const filtered = filterSession(payload, live);
      expect(filtered.selected).toEqual(payload.selected.filter((uuid) => live.blocks.has(uuid)));
      expect(filtered.collapsed).toEqual(payload.collapsed.filter((uuid) => live.blocks.has(uuid)));
      expect(filtered.drafts.map((draft) => draft.uuid)).toEqual(payload.drafts.filter((draft) => live.blocks.has(draft.uuid)).map((draft) => draft.uuid));
      expect(filtered.drafts.map((draft) => draft.document)).toEqual(payload.drafts.filter((draft) => live.blocks.has(draft.uuid)).map((draft) => draft.document));
      expect(filtered.pageId === null || live.pages.has(filtered.pageId)).toBe(true);
      expect(filtered.maxBlock === null || live.blocks.has(filtered.maxBlock)).toBe(true);
      expect(filtered.focus === null || live.blocks.has(filtered.focus.uuid)).toBe(true);
      // nothing survives by accident: no referenced uuid may be one the graph lost
      for (const uuid of [...filtered.selected, ...filtered.collapsed]) expect(live.blocks.has(uuid)).toBe(true);
      // a snapshot of the same page must never lose the reading position
      expect(filtered.scrollY).toBe(payload.scrollY);
      expect(filtered.version).toBe(1);
    }));
  });

  it("is idempotent and restart-stable for any filter pass", () => {
    fc.assert(fc.property(sessionPayload, liveGraph, (payload, live) => {
      const once = filterSession(payload, live);
      const twice = filterSession(once, live);
      expect(twice).toEqual(once);
      expect(() => filterSession(twice, live)).not.toThrow();
      expect(decodeSession(JSON.parse(encodeSession(once)))).toEqual(once);
      expect(filterSession(once, { pages: new Set<string>(), blocks: new Set<string>() })).toEqual({
        version: 1,
        pageId: null,
        collapsed: [],
        selected: [],
        maxBlock: null,
        scrollY: once.scrollY,
        focus: null,
        drafts: [],
      });
    }));
  });
});

describe("zoom invariants (design D5)", () => {
  /** Legal grid levels, out-of-range neighbours and off-grid values a stale store may carry. */
  const zoomStart = fc.oneof(
    fc.integer({ min: -5, max: 25 }).map((n) => n / 10),
    fc.integer({ min: 0, max: 30 }).map((n) => n / 10 + 0.037),
  );
  const moves: fc.Arbitrary<ReadonlyArray<-1 | 0 | 1>> = fc.array(fc.constantFrom(-1 as const, 0 as const, 1 as const), { minLength: 1, maxLength: 12 });

  it("keeps any sequence of ctrl+wheel moves inside the limits and on the one-decimal grid", () => {
    fc.assert(fc.property(zoomStart, moves, (start, sequence) => {
      let zoom = start;
      for (const move of sequence) {
        zoom = nextZoom(zoom, move);
        expect(Number.isFinite(zoom)).toBe(true);
        expect(zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
        expect(zoom).toBeLessThanOrEqual(ZOOM_MAX);
        expect(onGrid(zoom)).toBe(true);
        if (move === 0) expect(zoom).toBe(1);
      }
    }));
  });

  it("clamps any stored or computed value into a bounded grid level", () => {
    const anyNumber = fc.oneof(
      fc.integer({ min: -20000, max: 20000 }).map((n) => n / 1000),
      fc.integer({ min: -50, max: 50 }).map((n) => n / 10),
      fc.constant(Number.NaN),
      fc.constant(Number.POSITIVE_INFINITY),
      fc.constant(Number.NEGATIVE_INFINITY),
    );
    fc.assert(fc.property(anyNumber, (value) => {
      const zoom = clampZoom(value);
      expect(zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
      expect(zoom).toBeLessThanOrEqual(ZOOM_MAX);
      expect(onGrid(zoom)).toBe(true);
      if (!Number.isFinite(value)) expect(zoom).toBe(1);
    }));
  });

  it("accumulates a long ctrl+wheel ramp without float drift", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 60 }), fc.integer({ min: 1, max: 60 }), (ups, downs) => {
      let zoom = 1;
      for (let i = 0; i < ups; i++) zoom = nextZoom(zoom, 1);
      const ceiling = zoom;
      for (let i = 0; i < downs; i++) zoom = nextZoom(zoom, -1);
      expect(ceiling).toBe(Math.min(2, Math.round((1 + ups * 0.1) * 10) / 10));
      expect(zoom).toBe(Math.max(ZOOM_MIN, Math.round((ceiling - downs * 0.1) * 10) / 10));
      expect(onGrid(zoom)).toBe(true);
    }));
  });
});

describe("settings codec v2 invariants (add-journal-date-display-format D6)", () => {
  // Contract amendment pins: decode NEVER returns a partial or version-1 object — it yields either
  // null or a fully normalized v2 store whose format is always inside the closed preset registry.
  const stored = fc.oneof(
    fc.dictionary(fc.string({ maxLength: 12 }), fc.oneof(fc.integer(), fc.string({ maxLength: 12 }), fc.boolean(), fc.constant(null))),
    fc.record({ version: fc.constantFrom(1, 2, 3), zoom: fc.oneof(fc.integer({ min: -20, max: 40 }).map((n) => n / 10), fc.string({ maxLength: 4 })) }),
    fc.record({ version: fc.constant(2), zoom: fc.integer({ min: 5, max: 20 }).map((n) => n / 10), journalDateFormat: fc.string({ maxLength: 12 }) }),
    fc.record({ version: fc.constant(1), zoom: fc.integer({ min: 5, max: 20 }).map((n) => n / 10) }),
  );

  it("decodes any stored shape into null or a fully normalized v2 store", () => {
    fc.assert(fc.property(stored, (raw) => {
      const decoded = decodeSettings(raw);
      if (decoded === null) return;
      expect(decoded.version).toBe(2);
      expect(Number.isFinite(decoded.zoom)).toBe(true);
      expect(decoded.zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
      expect(decoded.zoom).toBeLessThanOrEqual(ZOOM_MAX);
      expect(isJournalDateFormat(decoded.journalDateFormat)).toBe(true);
    }));
  });

  it("round-trips every valid v2 store through the stored JSON text unchanged", () => {
    const appSettings = fc.record({
      version: fc.constant(2 as const),
      zoom: fc.integer({ min: 5, max: 20 }).map((n) => n / 10),
      journalDateFormat: fc.constantFrom(...JOURNAL_DATE_FORMATS),
    });
    fc.assert(fc.property(appSettings, (settings) => {
      expect(decodeSettings(JSON.parse(encodeSettings(settings)))).toEqual(settings);
    }));
  });

  it("defaults the format exactly when the store does not name a known one", () => {
    fc.assert(fc.property(fc.constantFrom("MM/DD/YYYY", "", "дд.мм", "YYYY-MM-DD"), (format) => {
      const decoded = decodeSettings({ version: 2, zoom: 1, journalDateFormat: format });
      expect(decoded?.journalDateFormat).toBe(isJournalDateFormat(format) ? format : DEFAULT_JOURNAL_DATE_FORMAT);
    }));
  });
});

it('own fold preferences retain order and filter only deleted UUIDs', () => {
  fc.assert(fc.property(fc.array(fc.string()), values => {
    const payload = { version: 1 as const, pageId: null, collapsed: ['tree'], foldedBlocks: values, selected: [], maxBlock: null, scrollY: 0, focus: null, drafts: [] };
    const decoded = decodeSession(JSON.parse(encodeSession(payload)))!;
    expect(decoded).toEqual(payload);
    const live = new Set(values.filter((_, index) => index % 2 === 0));
    expect(filterSession(decoded, { pages: new Set(), blocks: live }).foldedBlocks).toEqual(values.filter(uuid => live.has(uuid)));
  }));
});
