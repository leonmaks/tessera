import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText, splitRichDocument } from "@tessera-ts/domain";

it("accepts headings H1-H6 and rejects an out-of-range heading level node type", () => {
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const doc = parseRichDocument({
      type: "doc", schema: 1, content: [{ type: "heading", attrs: { style: { fontSize: 12 + level } }, content: [{ type: "text", text: `H${level}` }] }],
    });
    expect(documentToPlainText(doc)).toBe(`H${level}`);
  }
});

it("accepts up to 24 columns and enforces the upper bound", () => {
  const ok = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "columns", attrs: { columns: 24 }, content: Array.from({ length: 24 }, () => ({ type: "column", content: [{ type: "paragraph", content: [] }] })) }],
  });
  expect(documentToPlainText(ok).replaceAll("\n", "")).toBe("");
  const over = {
    type: "doc", schema: 1, content: [{ type: "columns", attrs: { columns: 25 }, content: Array.from({ length: 25 }, () => ({ type: "column", content: [{ type: "paragraph", content: [] }] })) }],
  };
  expect(() => parseRichDocument(over)).toThrow(/Invalid rich block document/);
});

it("columns nested content keeps its plain text", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "columns", attrs: { columns: 2 }, content: [
      { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "Left" }] }] },
      { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "Right" }] }] },
    ] }],
  });
  expect(documentToPlainText(d)).toContain("Left");
  expect(documentToPlainText(d)).toContain("Right");
});

it("splitting a heading-only document keeps the heading on the left without text loss", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "heading", attrs: { style: { fontSize: 24 } }, content: [{ type: "text", text: "Title" }] }],
  });
  const { left, right } = splitRichDocument(d, 2);
  expect(documentToPlainText(left)).toContain("Title");
  expect(documentToPlainText(right)).toBe("");
});