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

it("merge retains an opaque node without dropping known text", () => {
  const left = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [text("a")] }, { type: "widget", x: 1 }] });
  const right = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [text("b")] }] });
  const merged = mergeRichDocuments(left, right);
  expect(documentToPlainText(merged)).toContain("a");
  expect(documentToPlainText(merged)).toContain("b");
  const opaqueCount = (merged.content as unknown[]).filter(n => (n as { type: string }).type === "widget").length;
  expect(opaqueCount).toBe(1);
});