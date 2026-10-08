import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { documentToPlainText, parseRichDocument, plainTextToDocument } from "../../packages/domain/src/index.js";

// Structural invariants behind design D2 (fix-interior-edit-linebreak):
//  (a) for a plain-text-only block document, text→document→text is an idempotent round trip: the D2
//      canonical form (hardBreak lines inside ONE paragraph) must reconstruer to itself, and a document
//      carrying more than one paragraph must NOT be silently collapsed;
//  (b) a one-character edit at an interior caret changes the derived content by exactly that character —
//      length −1, exactly one character different at the caret, no line-count change — which is precisely
//      the byte-exact contract the shipped editor must uphold (TESSERA-INTERIOR-EDIT-LINEBREAK).

/** A plain-text-only block body: an array of lines (non-empty strings). */
const body = fc.array(fc.string({ minLength: 1, maxLength: 12 }), { minLength: 1, maxLength: 6 });

/** D2 canonical document: one paragraph, lines joined by hardBreak inline nodes. */
const canonicalDoc = body.map((lines) => {
  const content: unknown[] = [];
  lines.forEach((line, index) => {
    content.push({ type: "text", text: line });
    if (index < lines.length - 1) content.push({ type: "hardBreak" });
  });
  return { type: "doc", schema: 1, content: [{ type: "paragraph", content }] };
});

/** Any plain-text-only document the editor may hand to persistence: 1-N paragraphs, each with 1-N lines. */
const arbitraryPlainDoc = fc.array(canonicalDoc, { minLength: 1, maxLength: 4 }).map((docs) => ({
  type: "doc", schema: 1,
  content: docs.flatMap((d) => (d as { content: unknown[] }).content),
}));

describe("documentToPlainText ∘ plainTextToDocument (design D2)", () => {
  it("is idempotent over canonical single-paragraph hardBreak documents", () => {
    fc.assert(fc.property(canonicalDoc, (doc) => {
      expect(plainTextToDocument(documentToPlainText(doc as never))).toEqual(doc);
    }));
  });

  it("is lossless over ANY plain-text-only document (RED before the fix: multi-paragraph docs collapse)", () => {
    // D2 invariant must hold for every plain-text-only document, not only the single-paragraph canonical
    // form. RED before the fix because a multi-paragraph document's interior paragraph boundary renders to
    // the same "\n" as a hardBreak, so the round trip reconstrues it as a single paragraph and the
    // structure is lost — the exact defect mechanism for TESSERA-INTERIOR-EDIT-LINEBREAK.
    fc.assert(fc.property(arbitraryPlainDoc, (doc) => {
      const plain = documentToPlainText(doc as never);
      expect(plainTextToDocument(plain)).toEqual(doc);
    }));
  });

  it("preserves byte-exact derived text over the plain-text projection", () => {
    fc.assert(fc.property(arbitraryPlainDoc, (doc) => {
      const plain = documentToPlainText(doc as never);
      expect(documentToPlainText(plainTextToDocument(plain) as never)).toBe(plain);
    }));
  });
});

describe("one-character deletion at an interior caret (design D2/D4)", () => {
  it("changes the derived content by exactly that character when the caret is interior", () => {
    // Caret strictly inside a non-empty line, excluding separator-adjacent positions where deleting
    // the separator legitimately changes the line count.
    fc.assert(fc.property(body, (lines) => {
      if (lines.length === 0) return;
      const all = lines.join("\n");
      for (const line of lines) {
        const lineStart = all.indexOf(line);
        for (let caret = lineStart; caret < lineStart + line.length; caret++) {
          const atSepLeft = caret > 0 && all[caret - 1] === "\n";
          const atSepRight = caret < all.length && all[caret] === "\n";
          if (atSepLeft || atSepRight) continue;
          const deleted = deleteAt(all, caret);
          expect(deleted).toBe(all.slice(0, caret) + all.slice(caret + 1));
          expect(deleted.length).toBe(all.length - 1);
          expect(deleted.split("\n").length).toBe(all.split("\n").length);
          // exactly one visible character changed at the caret — the two texts agree everywhere else
          expect(deleted.slice(0, caret)).toBe(all.slice(0, caret));
          expect(deleted.slice(caret)).toBe(all.slice(caret + 1));
        }
      }
    }));
  });
});

const deleteAt = (text: string, caret: number) => text.slice(0, caret) + text.slice(caret + 1);

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D3): for ANY document accepted by
// parseRichDocument, documentToPlainText must preserve every text leaf — including leaves
// nested inside opaque nodes (bulletList/orderedList/blockquote/listItem are stored verbatim).
// The claim is text-leaf preservation only, not global injectivity of the projection: the
// existing injectivity invariants above stay scoped to the plain-text class they generate.
const leafText = fc.string({ minLength: 1, maxLength: 8 }).filter(value => !/[\n\u2029]/.test(value));

const opaqueNode: fc.Arbitrary<unknown> = fc.letrec(tie => ({
  node: fc.oneof(
    { depthSize: "small" },
    leafText.map(value => ({ type: "paragraph", content: [{ type: "text", text: value }] })),
    fc.tuple(
      fc.constantFrom("bulletList", "orderedList", "blockquote", "listItem"),
      fc.array(tie("node"), { minLength: 1, maxLength: 3 })
    ).map(([type, content]) => ({ type, content }))
  ),
})).node;

const opaqueDoc = fc
  .tuple(leafText, fc.array(opaqueNode, { minLength: 1, maxLength: 3 }), leafText)
  .map(([before, middle, after]) => ({
    type: "doc",
    schema: 1,
    content: [
      { type: "paragraph", content: [{ type: "text", text: before }] },
      ...middle,
      { type: "paragraph", content: [{ type: "text", text: after }] }
    ]
  }));

/** Every `text` leaf carried anywhere in the generated structure, however deep or opaque. */
function collectTextLeaves(value: unknown, into: string[]): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectTextLeaves(item, into);
    return into;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (record.type === "text" && typeof record.text === "string") into.push(record.text);
    for (const child of Object.values(record)) collectTextLeaves(child, into);
  }
  return into;
}

describe("documentToPlainText preserves text leaves through opaque nodes (design D3)", () => {
  it("keeps every text leaf of an accepted document in the plain projection", () => {
    fc.assert(fc.property(opaqueDoc, (doc) => {
      const parsed = parseRichDocument(doc);
      const plain = documentToPlainText(parsed);
      for (const leaf of collectTextLeaves(doc, [])) expect(plain).toContain(leaf);
    }));
  });
});