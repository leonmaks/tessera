import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText, richDocumentToString } from "@tessera-ts/domain";

it("accepts inline file attachments at arbitrary text positions", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [
      { type: "text", text: "before " },
      { type: "attachment", attrs: { asset: "asset-1", label: "file.pdf" } },
      { type: "text", text: " after" },
    ] }],
  });
  expect(documentToPlainText(d)).toBe("before file.pdf after");
});

it("accepts images with a resize width and persists the width", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [
      { type: "image", attrs: { asset: "img-1", width: 320 } },
    ] }],
  });
  expect(JSON.parse(richDocumentToString(d))).toMatchObject({ content: [{ content: [{ type: "image", attrs: { width: 320 } }] }] });
});

it("rejects an attachment without a valid asset id", () => {
  expect(() => parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "attachment", attrs: { asset: "" } }] }],
  })).toThrow(/Invalid rich block document/);
});

it("rejects an image with a non-positive width", () => {
  expect(() => parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "image", attrs: { asset: "img-1", width: 0 } }] }],
  })).toThrow(/Invalid rich block document/);
});

it("image resizing never changes the source asset", () => {
  const d = parseRichDocument({
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "image", attrs: { asset: "img-1", width: 200 } }] }],
  });
  const parsed = parseRichDocument(JSON.parse(richDocumentToString(d)));
  const first = parsed.content[0];
  expect(first).toMatchObject({ type: "paragraph" });
  const images = first && first.type === "paragraph" ? first.content : [];
  expect(images[0]).toMatchObject({ type: "image", attrs: { asset: "img-1" } });
});