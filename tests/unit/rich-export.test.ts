import { expect, it } from "vitest";
import { parseRichDocument, documentToMarkdown, documentToHtml, documentToPlainText } from "@tessera-ts/domain";
import type { RichDocument } from "@tessera-ts/domain";

const doc = (input: unknown): RichDocument => parseRichDocument(input);

it("exports a heading and bold/italic/strike marks to Markdown", () => {
  const d = doc({
    type: "doc", schema: 1, content: [
      { type: "heading", attrs: { style: { fontSize: 28 } }, content: [{ type: "text", text: "Title" }] },
      { type: "paragraph", content: [
        { type: "text", text: "bold", marks: [{ type: "bold" }] }, { type: "text", text: "italic", marks: [{ type: "italic" }] }
      ] },
    ],
  });
  const md = documentToMarkdown(d);
  expect(md).toContain("# Title");
  expect(md).toContain("**bold**");
  expect(md).toContain("*italic*");
});

it("loses color and background in Markdown but keeps them as HTML inline style", () => {
  const d = doc({
    type: "doc", schema: 1, content: [
      { type: "paragraph", attrs: { style: { foreground: "#ff0000", background: "#ffff00", fontSize: 16 } }, content: [{ type: "text", text: "Styled" }] },
    ],
  });
  expect(documentToMarkdown(d)).not.toContain("#ff0000");
  const html = documentToHtml(d);
  expect(html).toContain("style=\"");
  expect(html).toContain("color:#ff0000");
  expect(html).toContain("background-color:#ffff00");
  expect(html).toContain("font-size:16px");
});

it("exports a table as pipe-separated rows and header row", () => {
  const d = doc({
    type: "doc", schema: 1, content: [{ type: "table", content: [
      { type: "tableHeaderRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Name" }] }] }] },
      { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Ada" }] }] }] },
    ] }],
  });
  const md = documentToMarkdown(d);
  expect(md).toContain("| Name |");
  expect(md).toContain("| Ada |");
  const html = documentToHtml(d);
  expect(html).toContain("<table><tr><th>");
  expect(html).toContain("<td>");
});

it("exports collapsible details and columns structure", () => {
  const d = doc({
    type: "doc", schema: 1, content: [
      { type: "details", attrs: { open: false }, content: [
        { type: "detailsSummary", content: [{ type: "text", text: "Section" }] },
        { type: "detailsContent", content: [{ type: "paragraph", content: [{ type: "text", text: "Body" }] }] },
      ] },
      { type: "columns", attrs: { columns: 2 }, content: [
        { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "A" }] }] },
        { type: "column", content: [{ type: "paragraph", content: [{ type: "text", text: "B" }] }] },
      ] },
    ],
  });
  const html = documentToHtml(d);
  expect(html).toContain("<details><summary>Section</summary>");
  expect(html).toContain('class="columns"');
  expect(html).toContain('class="column"');
});

it("renders attachments and images inline as their label/asset and escapes HTML text", () => {
  const d = doc({
    type: "doc", schema: 1, content: [
      { type: "paragraph", content: [
        { type: "text", text: "a < b & c" },
        { type: "attachment", attrs: { asset: "asset-1", label: "file.pdf" } },
      ] },
      { type: "image", attrs: { asset: "img-1", width: 200 } },
    ],
  });
  expect(documentToHtml(d)).toContain("a &lt; b &amp; c");
  expect(documentToHtml(d)).toContain("file.pdf");
  expect(documentToHtml(d)).toContain("img-1");
  expect(documentToMarkdown(d)).toContain("file.pdf");
  expect(documentToMarkdown(d)).toContain("![img-1](img-1)");
});

it("markdown round-trips plain text through plainTextToDocument", () => {
  const text = "hello world";
  const d = doc(JSON.parse(JSON.stringify({ type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text }] }] })));
  expect(documentToMarkdown(d).trim()).toBe(text);
  expect(documentToPlainText(d)).toBe(text);
});