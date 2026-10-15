import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText, richDocumentToString } from "@tessera-ts/domain";

it("accepts collapsible sections with a persisted open state", () => {
  const open = parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "details", attrs: { open: true }, content: [
        { type: "detailsSummary", content: [{ type: "text", text: "Open" }] },
        { type: "detailsContent", content: [{ type: "paragraph", content: [{ type: "text", text: "Body" }] }] },
      ] },
    ],
  });
  const closed = parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "details", attrs: { open: false }, content: [
        { type: "detailsSummary", content: [{ type: "text", text: "Closed" }] },
        { type: "detailsContent", content: [{ type: "paragraph", content: [{ type: "text", text: "Hidden" }] }] },
      ] },
    ],
  });
  expect(documentToPlainText(open)).toContain("Body");
  expect(JSON.parse(richDocumentToString(open))).toMatchObject({ content: [{ attrs: { open: true } }] });
  expect(JSON.parse(richDocumentToString(closed))).toMatchObject({ content: [{ attrs: { open: false } }] });
});

it("a details section without an explicit open state defaults to closed", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "details", content: [
        { type: "detailsSummary", content: [{ type: "text", text: "Summary" }] },
        { type: "detailsContent", content: [{ type: "paragraph", content: [{ type: "text", text: "…" }] }] },
      ] },
    ],
  });
  expect(documentToPlainText(d)).toContain("Summary");
});

it("rejects a details node with a non-boolean open state", () => {
  expect(() => parseRichDocument({
    type: "doc", schema: 1, content: [
      { type: "details", attrs: { open: "yes" }, content: [
        { type: "detailsSummary", content: [] },
      ] },
    ],
  })).toThrow(/Invalid rich block document/);
});