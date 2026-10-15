import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText } from "@tessera-ts/domain";
import { createGraphDatabase } from "../../packages/graph-db/src/index.js";
import { createOutliner } from "../../packages/outliner/src/index.js";

function ids() {
  let value = 0;
  return { next: () => `00000000-0000-4000-8000-${(++value).toString().padStart(12, "0")}` };
}

it("accepts left, center, right and justify alignment on a paragraph", () => {
  for (const align of ["left", "center", "right", "justify"] as const) {
    const d = parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { align }, content: [{ type: "text", text: "x" }] }] });
    expect(documentToPlainText(d)).toBe("x");
  }
});

it("rejects an unknown alignment value", () => {
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "paragraph", attrs: { align: "middle" }, content: [] }] })).toThrow(/Invalid rich block document/);
});

it("indent and outdent move a block between hierarchy levels", async () => {
  const uuid = ids();
  const graph = createGraphDatabase({ path: ":memory:", clock: { now: () => 1 }, uuid });
  const outliner = createOutliner({ graph, uuid });
  const page = await outliner.createPage("P");
  const a = await outliner.insertBlock({ content: "A", position: { kind: "last-child", parent: page.uuid } });
  const b = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: page.uuid } });
  await outliner.indent([b.uuid]);
  let snapshot = await outliner.snapshot();
  expect((snapshot.block(b.uuid)).parent).toBe(a.uuid);
  expect(snapshot.children(a.uuid).map(block => block.uuid)).toEqual([b.uuid]);
  await outliner.outdent([b.uuid]);
  snapshot = await outliner.snapshot();
  expect((snapshot.block(b.uuid)).parent).toBe(page.uuid);
  expect(snapshot.children(page.uuid).map(block => block.uuid)).toEqual([a.uuid, b.uuid]);
});