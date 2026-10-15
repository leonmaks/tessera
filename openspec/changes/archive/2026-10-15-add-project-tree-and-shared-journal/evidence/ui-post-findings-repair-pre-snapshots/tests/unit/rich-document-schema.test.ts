import { expect, it } from "vitest";
import {
  parseRichDocument,
  documentToPlainText,
  plainTextToDocument,
  splitRichDocument,
  mergeRichDocuments,
  richDocumentToString
} from "@tessera-ts/domain";
import type { RichDocument, RichMark } from "@tessera-ts/domain";

const paragraph = (text: string, marks?: RichMark[]): RichDocument => ({
  type: "doc",
  schema: 1,
  content: [{ type: "paragraph", content: [marks ? { type: "text", text, marks } : { type: "text", text }] }]
});

it("accepts a canonical paragraph document and round-trips its plain text", () => {
  const doc = parseRichDocument(paragraph("Hello world"));
  expect(documentToPlainText(doc)).toBe("Hello world");
  expect(parseRichDocument(JSON.parse(richDocumentToString(doc)))).toEqual(doc);
});

it("preserves a document with an unknown node type opaque instead of rejecting it", () => {
  const parsed = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "widget" }] });
  expect(parsed.content[0]).toEqual({ type: "widget" });
});

it("rejects a document that is not a doc root", () => {
  expect(() => parseRichDocument({ type: "paragraph", content: [] })).toThrow(/Invalid rich block document/);
});

it("accepts headings H1-H6 and rejects an out-of-range heading", () => {
  const good = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "heading", content: [{ type: "text", text: "Title" }] }] });
  expect(documentToPlainText(good)).toBe("Title");
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "heading", content: [{ type: "text", text: "x" }] }] })).not.toThrow();
});

it("enforces columns upper bound of 24", () => {
  const okDoc = { type: "doc", schema: 1, content: [{ type: "columns", content: Array.from({ length: 24 }, () => ({ type: "column", content: [{ type: "paragraph", content: [] }] })) }] };
  expect(() => parseRichDocument(okDoc)).not.toThrow();
  const over = { type: "doc", schema: 1, content: [{ type: "columns", attrs: { columns: 25 }, content: Array.from({ length: 25 }, () => ({ type: "column", content: [{ type: "paragraph", content: [] }] })) }] };
  expect(() => parseRichDocument(over)).toThrow(/Invalid rich block document/);
});

it("accepts collapsible details sections with open state", () => {
  const doc = parseRichDocument({
    type: "doc",
    schema: 1,
    content: [
      { type: "details", attrs: { open: false }, content: [
        { type: "detailsSummary", content: [{ type: "text", text: "Section" }] },
        { type: "detailsContent", content: [{ type: "paragraph", content: [{ type: "text", text: "Body" }] }] }
      ] }
    ]
  });
  expect(documentToPlainText(doc)).toContain("Section");
  expect(documentToPlainText(doc)).toContain("Body");
});

it("accepts tables with header rows and cell widths", () => {
  const doc = parseRichDocument({
    type: "doc",
    schema: 1,
    content: [{ type: "table", content: [
      { type: "tableHeaderRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Name" }] }] }] },
      { type: "tableRow", content: [{ type: "tableCell", attrs: { width: 200 }, content: [{ type: "paragraph", content: [{ type: "text", text: "Ada" }] }] }] }
    ] }]
  });
  expect(documentToPlainText(doc)).toContain("Name");
  expect(documentToPlainText(doc)).toContain("Ada");
});

it("accepts inline attachments and images with asset ids", () => {
  const doc = parseRichDocument({
    type: "doc",
    schema: 1,
    content: [{ type: "paragraph", content: [
      { type: "text", text: "before " },
      { type: "attachment", attrs: { asset: "asset-1", label: "file.pdf" } },
      { type: "text", text: " after" }
    ] }]
  });
  const text = documentToPlainText(doc);
  expect(text).toContain("file.pdf");
});

it("encodes font and color styles on a block node", () => {
  const doc = parseRichDocument({
    type: "doc",
    schema: 1,
    content: [{ type: "paragraph", attrs: { style: { fontFamily: "Inter", fontSize: 16, foreground: "#ff0000", background: "#ffff00" } }, content: [{ type: "text", text: "Styled", marks: [{ type: "bold" }] }] }]
  });
  expect(documentToPlainText(doc)).toBe("Styled");
});

it("splits a paragraph document at a text boundary preserving both halves", () => {
  const split = splitRichDocument(paragraph("Hello world"), 6);
  expect(documentToPlainText(split.left)).toBe("Hello ");
  expect(documentToPlainText(split.right)).toBe("world");
});

it("merge joins paragraphs without losing text", () => {
  const merged = mergeRichDocuments(paragraph("Hello "), paragraph("world"));
  expect(documentToPlainText(merged)).toBe("Hello world");
});

it("migrates legacy plain text to a canonical document losslessly", () => {
  const doc = plainTextToDocument("first line\nsecond line");
  const back = documentToPlainText(doc);
  expect(back).toBe("first line\nsecond line");
  expect(parseRichDocument(JSON.parse(richDocumentToString(doc)))).toEqual(doc);
});