import { describe, expect, it } from "vitest";
import { canonicalizeEditorDocument, headingFontSize } from "../../apps/web/src/draft-boundary.js";
import { documentToPlainText, parseRichDocument, richDocumentSchema } from "@tessera-ts/domain";

// Regression fixtures for TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM (§3 defect): TipTap emits
// heading `attrs.level`; the graph canon encodes level through `attrs.style.fontSize`. The draft
// boundary must rewrite one vocabulary into the other without ever loosening the schema check.

describe("headingFontSize", () => {
  it("mirrors the domain depthToLevel bands (>=28→H1, >=24→H2, >=20→H3)", () => {
    expect(headingFontSize(1)).toBe(28);
    expect(headingFontSize(2)).toBe(24);
    expect(headingFontSize(3)).toBe(20);
    // Levels below 4 have no separate band in depthToLevel, so they clamp to the H3 floor.
    expect(headingFontSize(4)).toBe(20);
    expect(headingFontSize(6)).toBe(20);
  });
});

describe("canonicalizeEditorDocument", () => {
  it("rewrites the live editor payload captured in the §3 trace into a canonical document", () => {
    const live = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Parent" }] },
        { type: "paragraph" },
      ],
    };
    const result = canonicalizeEditorDocument(live);
    expect(richDocumentSchema.safeParse(result).success).toBe(true);
    const doc = parseRichDocument(result);
    expect(documentToPlainText(doc)).toContain("Parent");
    const heading = doc.content[0] as { attrs?: { style?: { fontSize?: number } } } | undefined;
    expect(heading?.attrs?.style?.fontSize).toBe(24);
  });

  it("drops level but keeps an explicit canonical fontSize", () => {
    const doc = {
      type: "doc",
      schema: 1,
      content: [{ type: "heading", attrs: { level: 1, style: { fontSize: 33, foreground: "#123456" } }, content: [] }],
    };
    const result = canonicalizeEditorDocument(doc) as typeof doc;
    expect(result.content[0]?.attrs).toEqual({ style: { fontSize: 33, foreground: "#123456" } });
    expect(richDocumentSchema.safeParse(result).success).toBe(true);
  });

  it("normalizes headings nested inside columns and leaves canonical documents untouched", () => {
    const nested = {
      type: "doc",
      schema: 1,
      content: [
        {
          type: "columns",
          content: [{ type: "column", content: [{ type: "heading", attrs: { level: 1 }, content: [] }] }],
        },
      ],
    };
    const result = canonicalizeEditorDocument(nested) as typeof nested;
    const column = (result.content[0] as unknown as { content: { content: unknown[] }[] }).content[0];
    expect(column?.content[0]).toEqual({ type: "heading", attrs: { style: { fontSize: 28 } }, content: [] });
    const canonical = { type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "keep" }] }] };
    expect(canonicalizeEditorDocument(canonical)).toBe(canonical);
  });

  it("passes non-doc values through untouched so validation still rejects them", () => {
    for (const junk of [undefined, null, "text", 7, { type: "doc" }, [], { type: "doc", content: {} }]) {
      expect(canonicalizeEditorDocument(junk)).toBe(junk);
    }
    const bogus = { type: "doc", schema: 1, content: [{ type: "paragraph", bogus: true }] };
    expect(richDocumentSchema.safeParse(canonicalizeEditorDocument(bogus)).success).toBe(false);
  });
});
