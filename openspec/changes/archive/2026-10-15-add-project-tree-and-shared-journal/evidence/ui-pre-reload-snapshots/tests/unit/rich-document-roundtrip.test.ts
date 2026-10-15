import { expect, it } from "vitest";
import { documentToPlainText, plainTextToDocument } from "@tessera-ts/domain";

// D2 invariant (design.md): for a plain-text-only block document, text→document→text must be an exact
// round-trip and document→text→document must return the SAME canonical document. This is the core of
// the TESSERA-INTERIOR-EDIT-LINEBREAK fix: intra-block lines are `hardBreak` inline nodes inside a single
// paragraph (the only shape the migration/legacy paths produce), so the plain-text caret model stays total
// and injective. Before the fix, `documentToPlainText` rendered paragraph boundaries AND hardBreak nodes
// both as "\n", and `plainTextToDocument` always rebuilt one paragraph — so a document whose plain text
// derived an interior "\n" was not reproduced exactly.

const text = (t: string) => ({ type: "text" as const, text: t });
const hardBreak = () => ({ type: "hardBreak" as const });
const paragraph = (content: unknown[]) => ({ type: "paragraph" as const, content });

/** D2 round-trip: document → plain text → document must be the identical canonical document. */
function expectDocumentRoundTrip(doc: unknown) {
  const plain = documentToPlainText(doc as never);
  expect(plainTextToDocument(plain)).toEqual(doc);
}

it("round-trips a single-line paragraph exactly", () => {
  const doc = { type: "doc", schema: 1, content: [paragraph([text("Hello world")])] };
  expectDocumentRoundTrip(doc);
});

it("round-trips two lines created by hard breaks inside one paragraph exactly", () => {
  // The executed shipping shape after one Enter inside a block: "Hello world\nagain\n".
  const doc = {
    type: "doc", schema: 1,
    content: [paragraph([text("Hello world"), hardBreak(), text("again"), hardBreak()])],
  };
  expectDocumentRoundTrip(doc);
});

it("round-trips multiple hardBreak-separated lines without a trailing break exactly", () => {
  const doc = {
    type: "doc", schema: 1,
    content: [paragraph([text("a"), hardBreak(), text("b"), hardBreak(), text("c")])],
  };
  expectDocumentRoundTrip(doc);
});

it("round-trips a leading empty line created by a leading hard break exactly", () => {
  const doc = { type: "doc", schema: 1, content: [paragraph([hardBreak(), text("second")])] };
  expectDocumentRoundTrip(doc);
});

it("round-trips consecutive empty lines (repeated hard breaks) exactly", () => {
  const doc = {
    type: "doc", schema: 1,
    content: [paragraph([text("a"), hardBreak(), hardBreak(), text("b")])],
  };
  expectDocumentRoundTrip(doc);
});

it("derived plain text of the executed two-line block is byte-stable", () => {
  const doc = {
    type: "doc", schema: 1,
    content: [paragraph([text("Hello world"), hardBreak(), text("again"), hardBreak()])],
  };
  expect(documentToPlainText(doc as never)).toBe("Hello world\nagain\n");
});

it("round-trips a two-paragraph plain-text-only document (no silent paragraph loss)", () => {
  // The defect class: an interior edit must never turn one block into two paragraphs. If a plain-text-only
  // document ever carries two paragraphs (e.g. a line break expressed as a paragraph boundary), the
  // text→document→text round-trip must NOT silently collapse it — this assertion is RED before the fix
  // because documentToPlainText treats paragraph joins and hardBreaks identically, so the two-paragraph
  // form reconstrues as a single paragraph with a hardBreak and the original structure is lost.
  const doc = {
    type: "doc", schema: 1,
    content: [paragraph([text("Hello world")]), paragraph([text("again")])],
  };
  expectDocumentRoundTrip(doc);
});