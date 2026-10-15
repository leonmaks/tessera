import { describe, expect, it } from "vitest";
import { SESSION_KEY, encodeSession, decodeSession, filterSession } from "../../apps/web/src/session.js";
import type { SessionPayload } from "../../apps/web/src/session.js";

// Red baseline for add-autosave-session-restore-zoom (tasks 1.2): apps/web/src/session.ts does not
// exist yet, so this file MUST fail on module resolution — never on a weakened assertion.
// Pinned contract choices (recorded so a later green pass cannot silently change them):
//  (1) decodeSession takes an ALREADY-PARSED value. A storage reader does JSON.parse first; handing
//      decodeSession the unparsed JSON text of an otherwise perfect payload therefore yields null.
//  (2) A focus offset must be a non-negative finite number; a negative offset is out of range.

const richDocument = (text: string): unknown => ({
  type: "doc",
  schema: 1,
  content: [
    { type: "paragraph", content: [{ type: "text", text }, { type: "hardBreak" }] },
    { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: `${text}-пункт` }] }] }] },
  ],
});

const fullPayload = (): SessionPayload => ({
  version: 1,
  pageId: "page-a",
  collapsed: ["b2", "b7"],
  selected: ["b7"],
  maxBlock: "b9",
  scrollY: 312.5,
  focus: { uuid: "b7", offset: 4 },
  drafts: [{ uuid: "b7", document: richDocument("черновик") }],
});

const minimalPayload = (): SessionPayload => ({
  version: 1,
  pageId: null,
  collapsed: [],
  selected: [],
  maxBlock: null,
  scrollY: 0,
  focus: null,
  drafts: [],
});

const live = (pages: string[], blocks: string[]) => ({ pages: new Set(pages), blocks: new Set(blocks) });

describe("session storage key", () => {
  it("is the versioned tessera session key", () => {
    expect(SESSION_KEY).toBe("tessera.session.v1");
  });
});

describe("encodeSession ∘ decodeSession round trip", () => {
  it("restores a full payload deep-equal through the storage string form", () => {
    const payload = fullPayload();
    const raw = encodeSession(payload);
    expect(typeof raw).toBe("string");
    const decoded = decodeSession(JSON.parse(raw));
    expect(decoded).not.toBeNull();
    expect(decoded).toEqual(payload);
    expect(decoded).toEqual(decodeSession(JSON.parse(encodeSession(payload))));
  });

  it("round-trips an empty session without inventing state", () => {
    const payload = minimalPayload();
    expect(decodeSession(JSON.parse(encodeSession(payload)))).toEqual(payload);
  });

  it("keeps every draft document structurally intact including opaque nested nodes", () => {
    const payload: SessionPayload = {
      ...minimalPayload(),
      drafts: [
        { uuid: "b1", document: richDocument("один") },
        { uuid: "b2", document: { type: "doc", schema: 1, content: [] } },
        { uuid: "b3", document: null },
      ],
    };
    const decoded = decodeSession(JSON.parse(encodeSession(payload)));
    expect(decoded).not.toBeNull();
    expect(decoded).toEqual(payload);
    expect(decoded!.drafts.map((draft) => draft.uuid)).toEqual(["b1", "b2", "b3"]);
    expect(decoded!.drafts[0]!.document).toEqual(richDocument("один"));
    expect(decoded!.drafts[1]!.document).toEqual({ type: "doc", schema: 1, content: [] });
    expect(decoded!.drafts[2]!.document).toBeNull();
  });
});

describe("decodeSession rejects anything malformed instead of guessing", () => {
  it("accepts the pinned-good baseline shape", () => {
    expect(decodeSession(JSON.parse(encodeSession(fullPayload())))).toEqual(fullPayload());
  });

  it("rejects non-object and unparsed inputs", () => {
    const text = encodeSession(fullPayload());
    for (const junk of [undefined, null, "not json", true, false, 42, NaN, [], text]) {
      expect(decodeSession(junk)).toBeNull();
    }
  });

  it("rejects a wrong or missing version", () => {
    for (const version of [2, 0, "1", null, undefined]) {
      expect(decodeSession({ ...fullPayload(), version })).toBeNull();
    }
  });

  it("rejects a missing field of the pinned schema", () => {
    const base = fullPayload() as unknown as Record<string, unknown>;
    for (const field of ["version", "pageId", "collapsed", "selected", "maxBlock", "scrollY", "focus", "drafts"]) {
      const clone: Record<string, unknown> = { ...base };
      delete clone[field];
      expect(decodeSession(clone)).toBeNull();
    }
  });

  it("rejects wrong field types", () => {
    expect(decodeSession({ ...fullPayload(), pageId: 7 })).toBeNull();
    expect(decodeSession({ ...fullPayload(), collapsed: "b2" })).toBeNull();
    expect(decodeSession({ ...fullPayload(), collapsed: [1, 2] })).toBeNull();
    expect(decodeSession({ ...fullPayload(), selected: { uuid: "b7" } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), maxBlock: 9 })).toBeNull();
    expect(decodeSession({ ...fullPayload(), scrollY: "312.5" })).toBeNull();
    expect(decodeSession({ ...fullPayload(), scrollY: null })).toBeNull();
    expect(decodeSession({ ...fullPayload(), drafts: {} })).toBeNull();
  });

  it("rejects an out-of-range scroll offset", () => {
    for (const scrollY of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0.5]) {
      expect(decodeSession({ ...fullPayload(), scrollY })).toBeNull();
    }
  });

  it("rejects a malformed focus target", () => {
    expect(decodeSession({ ...fullPayload(), focus: {} })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { uuid: 7, offset: 1 } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { uuid: "b7", offset: "2" } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { uuid: "b7" } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { offset: 2 } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { uuid: "b7", offset: -1 } })).toBeNull();
    expect(decodeSession({ ...fullPayload(), focus: { uuid: "b7", offset: Number.NaN } })).toBeNull();
  });

  it("rejects malformed drafts", () => {
    expect(decodeSession({ ...fullPayload(), drafts: ["b1"] })).toBeNull();
    expect(decodeSession({ ...fullPayload(), drafts: [{ document: null }] })).toBeNull();
    expect(decodeSession({ ...fullPayload(), drafts: [{ uuid: 1, document: null }] })).toBeNull();
  });
});

describe("filterSession degrades against the live graph, never throws", () => {
  it("keeps everything that still exists", () => {
    const payload = fullPayload();
    const filtered = filterSession(payload, live(["page-a"], ["b2", "b7", "b9"]));
    expect(filtered).toEqual(payload);
  });

  it("drops vanished uuids and nulls a vanished page while preserving the scroll offset", () => {
    const payload: SessionPayload = {
      version: 1,
      pageId: "deleted-page",
      collapsed: ["b2", "gone", "b7"],
      selected: ["gone", "b7"],
      maxBlock: "gone",
      scrollY: 980,
      focus: { uuid: "gone", offset: 2 },
      drafts: [{ uuid: "gone", document: richDocument("сирота") }, { uuid: "b7", document: richDocument("живой") }],
    };
    const filtered = filterSession(payload, live(["page-a"], ["b2", "b7"]));
    expect(filtered.pageId).toBeNull();
    expect(filtered.collapsed).toEqual(["b2", "b7"]);
    expect(filtered.selected).toEqual(["b7"]);
    expect(filtered.maxBlock).toBeNull();
    expect(filtered.focus).toBeNull();
    expect(filtered.scrollY).toBe(980);
    expect(filtered.version).toBe(1);
    expect(filtered.drafts.map((draft) => draft.uuid)).toEqual(["b7"]);
    expect(filtered.drafts[0]!.document).toEqual(richDocument("живой"));
  });

  it("degrades to an empty session when nothing of the snapshot survived", () => {
    const filtered = filterSession(fullPayload(), live([], []));
    expect(filtered).toEqual({
      version: 1,
      pageId: null,
      collapsed: [],
      selected: [],
      maxBlock: null,
      scrollY: 312.5,
      focus: null,
      drafts: [],
    });
  });

  it("is idempotent and total over an already-filtered payload", () => {
    const once = filterSession(fullPayload(), live(["page-a"], ["b7"]));
    const twice = filterSession(once, live(["page-a"], ["b7"]));
    expect(twice).toEqual(once);
    expect(() => filterSession(twice, live([], []))).not.toThrow();
    expect(filterSession(twice, live([], [])).selected).toEqual([]);
  });
});

describe('individual content preferences in version 1', () => {
  it('round trips and filters own folds separately from the tree', () => {
    const payload = { ...minimalPayload(), collapsed: ['parent'], foldedBlocks: ['child', 'deleted'] };
    const decoded = decodeSession(JSON.parse(encodeSession(payload)));
    expect(decoded).toEqual(payload);
    expect(filterSession(decoded!, { pages: new Set(), blocks: new Set(['parent', 'child']) })).toEqual({ ...payload, foldedBlocks: ['child'] });
  });
  it('preserves absence for old sessions and rejects invalid own preferences', () => {
    expect(decodeSession(minimalPayload())).toEqual(minimalPayload());
    expect(decodeSession({ ...minimalPayload(), foldedBlocks: [1] })).toBeNull();
    expect(decodeSession({ ...minimalPayload(), foldedBlocks: 'child' })).toBeNull();
  });
});
