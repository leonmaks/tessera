import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText, richDocumentToString } from "@tessera-ts/domain";

const table = (header: boolean) => ({
  type: "doc", schema: 1, content: [{ type: "table", content: [
    { type: header ? "tableHeaderRow" : "tableRow", content: [{ type: "tableCell", attrs: { width: 200 }, content: [{ type: "paragraph", content: [{ type: "text", text: "Cell" }] }] }] },
  ] }],
});

it("accepts tables with header rows and cell widths", () => {
  const d = parseRichDocument(table(true));
  expect(documentToPlainText(d)).toBe("Cell");
  expect(JSON.parse(richDocumentToString(d))).toMatchObject({ content: [{ content: [{ type: "tableHeaderRow", content: [{ attrs: { width: 200 } }] }] }] });
});

it("rejects an empty table row and an empty table", () => {
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "table", content: [ { type: "tableRow", content: [] } ] }] })).toThrow(/Invalid rich block document/);
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "table", content: [] }] })).toThrow(/Invalid rich block document/);
});

it("rejects a cell with a non-positive width", () => {
  expect(() => parseRichDocument((() => {
    const t = table(false);
    (t.content[0] as { content: unknown[] }).content = [{ type: "tableRow", content: [{ type: "tableCell", attrs: { width: -5 }, content: [] }] }];
    return t;
  })())).toThrow(/Invalid rich block document/);
});