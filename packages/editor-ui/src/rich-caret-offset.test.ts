import { expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import type { Node as PMNode } from "@tiptap/pm/model";
import { textOffsetToPosition } from "./rich-block-editor.js";
import { emptyRowCaretToPosition } from "./rich-section-extension.js";

// TESSERA-CARET-JUMPS-TO-START: every caret source on the shipped surface — the point of a mouse
// click over the read-only surface, the offset in a command reply, the offset restored from the
// session store — addresses the block in its logical plain-text space, and this mapping is the only
// thing standing between that number and the position ProseMirror actually selects. An
// off-by-one here is the user-visible defect itself, so the arithmetic is pinned directly instead
// of only through a browser click.
//
// The schema below is deliberately minimal: it carries exactly the node shapes the mapping has to
// survive (text runs, hard breaks, marks, nesting) so a position expectation cannot silently follow
// an unrelated schema change.
const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { content: "inline*", group: "block" },
    bulletList: { content: "listItem+", group: "block" },
    listItem: { content: "paragraph+" },
    details: { content: "detailsSummary detailsContent", group: "block" },
    detailsSummary: { content: "inline*" },
    detailsContent: { content: "(paragraph | details)+" },
    sectionFallback: { group: "block", atom: true, attrs: { original: {} } },
    text: { group: "inline" },
    hardBreak: { inline: true, group: "inline" }
  },
  marks: { bold: {} }
});

const text = (value: string, marks: "bold"[] = []) => schema.text(value, marks.map(name => schema.marks[name]!.create()));
const hardBreak = (): PMNode => schema.node("hardBreak");
const paragraph = (...inline: PMNode[]): PMNode => schema.node("paragraph", null, inline);
const doc = (...blocks: PMNode[]): PMNode => schema.node("doc", null, blocks);

it("maps a plain-text offset onto the text position counted from the start of the block", () => {
  const node = doc(paragraph(text("Hello world")));
  expect(textOffsetToPosition(node, 0)).toBe(1);
  expect(textOffsetToPosition(node, 6)).toBe(7);
  // The end of the last character is a real position, not the "end" fallback: that is where a caret
  // belongs after the whole line was typed.
  expect(textOffsetToPosition(node, 11)).toBe(12);
});

it("counts a hard break as exactly one logical character", () => {
  const node = doc(paragraph(text("ab"), hardBreak(), text("cd")));
  expect(textOffsetToPosition(node, 0)).toBe(1);
  expect(textOffsetToPosition(node, 2)).toBe(3);
  expect(textOffsetToPosition(node, 3)).toBe(4);
  expect(textOffsetToPosition(node, 5)).toBe(6);
});

it("keeps marks transparent to the logical offset", () => {
  const node = doc(paragraph(text("ab", ["bold"]), text("cd")));
  expect(textOffsetToPosition(node, 2)).toBe(3);
  expect(textOffsetToPosition(node, 3)).toBe(4);
});

it("resolves an offset past the last character to the end instead of a refused position", () => {
  const node = doc(paragraph(text("ab")));
  expect(textOffsetToPosition(node, 6)).toBe("end");
  expect(textOffsetToPosition(node, 999)).toBe("end");
});

it("still reaches into nested content when the offset lands inside it", () => {
  const node = doc(schema.node("bulletList", null, [
    schema.node("listItem", null, [paragraph(text("ab"))]),
    schema.node("listItem", null, [paragraph(text("cd"))])
  ]));
  expect(textOffsetToPosition(node, 0)).toBe(3);
  expect(textOffsetToPosition(node, 1)).toBe(4);
});

it('distinguishes standalone empty paragraphs and consecutive blank rows', () => {
  const node = doc(paragraph(text('A')), paragraph(), paragraph(hardBreak(), hardBreak(), text('B')));
  expect(emptyRowCaretToPosition(node, { sectionPath: '', row: 1, offset: 0 })).toBe(4);
  expect(emptyRowCaretToPosition(node, { sectionPath: '', row: 2, offset: 1 })).toBe(7);
  expect(emptyRowCaretToPosition(node, { sectionPath: '', row: 2, offset: 2 })).toBeUndefined();
});

it('resolves nested body and title rows while counting a fallback section slot', () => {
  const detail = (summary: PMNode[], body: PMNode[]) => schema.node('details', null, [
    schema.node('detailsSummary', null, summary), schema.node('detailsContent', null, body),
  ]);
  const node = doc(schema.node('sectionFallback', { original: { type: 'details' } }),
    detail([text('H')], [paragraph(), detail([hardBreak(), text('S')], [paragraph()])]));
  expect(emptyRowCaretToPosition(node, { sectionPath: '1', row: 0, offset: 0 })).toBe(7);
  expect(emptyRowCaretToPosition(node, { sectionPath: '1.0', row: 'summary', offset: 0 })).toBe(10);
  expect(emptyRowCaretToPosition(node, { sectionPath: '0', row: 0, offset: 0 })).toBeUndefined();
});
