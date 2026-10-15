import { expect, it } from "vitest";
import { parseRichDocument, richDocumentToString, documentToPlainText, PARAGRAPH_SEPARATOR } from "@tessera-ts/domain";

const text = (t: string, marks?: Array<{ readonly type: string; readonly attrs?: Record<string, unknown> }>) =>
  marks ? { type: "text" as const, text: t, marks } : { type: "text" as const, text: t };

/** Assert parse(serialize(doc)) preserves meaning and node identity for a corpus. */
function expectLossless(input: unknown) {
  const parsed = parseRichDocument(input);
  const roundtripped = parseRichDocument(JSON.parse(richDocumentToString(parsed)));
  expect(roundtripped).toEqual(parsed);
}

it("round-trips a paragraph with text", () => {
  expectLossless({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [text("Hello world")] }] });
});

it("round-trips headings H1-H6", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    expectLossless({ type: "doc", schema: 1, content: [{ type: "heading", content: [text(`Heading ${level}`)] }] });
  }
});

it("round-trips marks on a text node", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [text("styled", [{ type: "bold" }, { type: "strike" }])] }]
  });
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [text("colored", [{ type: "foreground", attrs: { color: "#ff0000" } }])] }]
  });
});

it("round-trips hard breaks between text", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [text("line1"), { type: "hardBreak" }, text("line2")] }]
  });
});

it("round-trips inline attachment and image nodes preserving asset identity", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [text("before "), { type: "attachment", attrs: { asset: "asset-1", label: "file.pdf" } }, text(" after")] }]
  });
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [{ type: "image", attrs: { asset: "asset-2", width: 320 } }] }]
  });
});

it("round-trips tables with header rows and cell widths", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "table", content: [
      { type: "tableHeaderRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [text("Name")] }] }] },
      { type: "tableRow", content: [{ type: "tableCell", attrs: { width: 200 }, content: [{ type: "paragraph", content: [text("Ada")] }] }] }
    ] }]
  });
});

it("round-trips columns and details sections", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "columns", attrs: { columns: 2 }, content: [
      { type: "column", content: [{ type: "paragraph", content: [text("left")] }] },
      { type: "column", content: [{ type: "paragraph", content: [text("right")] }] }
    ] }]
  });
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "details", attrs: { open: false }, content: [
      { type: "detailsSummary", content: [text("Section")] },
      { type: "detailsContent", content: [{ type: "paragraph", content: [text("Body")] }] }
    ] }]
  });
});

it("round-trips block-level style (font/size/colors)", () => {
  expectLossless({
    type: "doc", schema: 1,
    content: [{ type: "paragraph", attrs: { style: { fontFamily: "Inter", fontSize: 16, foreground: "#000", background: "#fff" } }, content: [text("Styled")] }]
  });
});

it("plain text of a corpus is deterministic", () => {
  const doc = parseRichDocument({
    type: "doc", schema: 1,
    content: [{ type: "heading", content: [text("Title")] }, { type: "paragraph", content: [text("Body")] }]
  });
  // Heading + paragraph are two adjacent paragraph-like blocks → paragraph boundary (D2 separator).
  expect(documentToPlainText(doc)).toBe(`Title${PARAGRAPH_SEPARATOR}Body`);
});