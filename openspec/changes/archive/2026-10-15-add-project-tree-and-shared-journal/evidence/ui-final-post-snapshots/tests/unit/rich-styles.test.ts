import { expect, it } from "vitest";
import { parseRichDocument, plainTextToDocument, documentToPlainText, richDocumentToString, PARAGRAPH_SEPARATOR } from "@tessera-ts/domain";
import type { RichDocument } from "@tessera-ts/domain";

it("accepts fragment marks bold, italic and strike", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [
      { type: "text", text: "a", marks: [{ type: "bold" }] },
      { type: "text", text: "b", marks: [{ type: "italic" }] },
      { type: "text", text: "c", marks: [{ type: "strike" }] },
    ] }],
  });
  expect(documentToPlainText(d)).toBe("abc");
});

it("accepts highlight with a color and rejects a highlight with an empty color", () => {
  const ok = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "highlight", attrs: { color: "#ffee00" } }] }] }] });
  expect(documentToPlainText(ok)).toBe("x");
  const bare = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "highlight" }] }] }] });
  expect(documentToPlainText(bare)).toBe("x");
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "highlight", attrs: { color: "" } }] }] }] })).toThrow(/Invalid rich block document/);
});

it("accepts foreground/background/font marks and block-level style", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "paragraph", content: [{ type: "text", text: "run", marks: [{ type: "foreground", attrs: { color: "#ff0000" } }, { type: "background", attrs: { color: "#ffff00" } }] }] },
      { type: "paragraph", attrs: { style: { fontFamily: "Inter", fontSize: 16 } }, content: [{ type: "text", text: "block" }] },
    ],
  });
  // Two adjacent paragraphs serialized as a paragraph boundary (D2 separator), not a hard break.
  expect(documentToPlainText(d)).toBe(`run${PARAGRAPH_SEPARATOR}block`);
});

it("font size must be a positive integer and bounded", () => {
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { style: { fontSize: 0 } }, content: [] }] })).toThrow(/Invalid rich block document/);
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { style: { fontSize: 600 } }, content: [] }] })).toThrow(/Invalid rich block document/);
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { style: { fontSize: 16.5 } }, content: [] }] })).toThrow(/Invalid rich block document/);
});

it("fragment, block and default levels round-trip through JSON serialization", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "paragraph", attrs: { style: { foreground: "#123456" } }, content: [{ type: "text", text: "defaulted", marks: [{ type: "bold" }] }] },
    ],
  });
  expect(parseRichDocument(JSON.parse(richDocumentToString(d)))).toEqual(d);
});

it("a paragraph with alignment is accepted", () => {
  const d = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { align: "center" }, content: [{ type: "text", text: "centered" }] }] });
  expect(documentToPlainText(d)).toBe("centered");
});

it("plain text migration preserves newlines as hard breaks in plain text", () => {
  const d = plainTextToDocument("one\ntwo");
  expect(documentToPlainText(d)).toBe("one\ntwo");
});