import { expect, it } from "vitest";
import {
  parseRichDocument,
  richDocumentToString,
  documentToPlainText,
  splitRichDocument,
  mergeRichDocuments
} from "@tessera-ts/domain";

const text = (t: string) => ({ type: "text" as const, text: t });

it("preserves an unknown block node opaque across a save round-trip", () => {
  const unknown = { type: "widget-v2", meta: { ref: "future" }, payload: 1, nested: { a: [1, 2] } };
  const doc = { type: "doc", schema: 1, content: [unknown] };
  // Currently parseRichDocument throws on unknown node types; after the phase-14
  // delta it must retain the unknown node verbatim (opaque), not reject it.
  const parsed = parseRichDocument(doc);
  expect(parsed.content[0]).toEqual(unknown);
  const roundtripped = parseRichDocument(JSON.parse(richDocumentToString(parsed)));
  expect(roundtripped.content[0]).toEqual(unknown);
});

it("preserves an unknown inline node opaque within a paragraph", () => {
  const paragraph = { type: "paragraph", content: [text("a"), { type: "futureInline", key: "v" }, text("b")] };
  const doc = parseRichDocument({ type: "doc", schema: 1, content: [paragraph] });
  const saved = JSON.parse(richDocumentToString(doc));
  expect(saved.content[0].content[1]).toEqual({ type: "futureInline", key: "v" });
});

it("opaque block node contributes no plain text and does not shift known text offsets", () => {
  const doc = parseRichDocument({
    type: "doc", schema: 1,
    content: [
      { type: "paragraph", content: [text("a")] },
      { type: "widget", x: 1 },
      { type: "paragraph", content: [text("b")] }
    ]
  });
  expect(documentToPlainText(doc)).toBe("a\nb");
});

it("split treats an opaque node as an atomic unit", () => {
  const doc = parseRichDocument({
    type: "doc", schema: 1,
    content: [
      { type: "paragraph", content: [text("hello")] },
      { type: "widget", x: 1 },
      { type: "paragraph", content: [text("world")] }
    ]
  });
  const split = splitRichDocument(doc, 5);
  // Left side holds the opaque node as one unit; nothing is dropped on either side.
  const leftOpaque = (split.left.content as unknown[]).filter(n => (n as { type: string }).type === "widget");
  const rightOpaque = (split.right.content as unknown[]).filter(n => (n as { type: string }).type === "widget");
  expect(leftOpaque.length + rightOpaque.length).toBe(1);
});

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D3): an opaque node that DOES carry
// descendants must not erase their text from the plain projection. This asserts text-leaf
// preservation (display/search/export keep carrying the block), NOT bijectivity of the
// projection — opaque nodes are never reconstructed from plain text (see tasks 1.3/1.4).
it("an opaque list projects its descendants' text instead of vanishing", () => {
  const doc = parseRichDocument({
    type: "doc", schema: 1,
    content: [
      { type: "paragraph", content: [text("a")] },
      {
        type: "bulletList",
        content: [
          { type: "listItem", content: [{ type: "paragraph", content: [text("L1")] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [text("L2")] }] }
        ]
      },
      { type: "paragraph", content: [text("b")] }
    ]
  });
  const plain = documentToPlainText(doc);
  expect(plain).toContain("L1");
  expect(plain).toContain("L2");
  // Known surrounding text stays intact and no projection marker is invented: exactly the
  // four text leaves survive, one per paragraph boundary (same separators as known blocks).
  expect(plain.split(/[\n\u2029]/).filter((line) => line.length > 0)).toEqual(["a", "L1", "L2", "b"]);
});

it("an opaque blockquote projects its inner paragraph text", () => {
  const doc = parseRichDocument({
    type: "doc", schema: 1,
    content: [
      { type: "paragraph", content: [text("q")] },
      { type: "blockquote", attrs: { quote: true }, content: [{ type: "paragraph", content: [text("inner")] }] }
    ]
  });
  const plain = documentToPlainText(doc);
  expect(plain.split(/[\n\u2029]/).filter((line) => line.length > 0)).toEqual(["q", "inner"]);
});

it("merge retains an opaque node without dropping known text", () => {
  const left = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [text("a")] }, { type: "widget", x: 1 }] });
  const right = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [text("b")] }] });
  const merged = mergeRichDocuments(left, right);
  expect(documentToPlainText(merged)).toContain("a");
  expect(documentToPlainText(merged)).toContain("b");
  const opaqueCount = (merged.content as unknown[]).filter(n => (n as { type: string }).type === "widget").length;
  expect(opaqueCount).toBe(1);
});