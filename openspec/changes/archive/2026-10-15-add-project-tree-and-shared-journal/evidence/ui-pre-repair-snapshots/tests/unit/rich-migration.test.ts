import { expect, it } from "vitest";
import { createGraphDatabase } from "../../packages/graph-db/src/index.js";
import { createOutliner } from "../../packages/outliner/src/index.js";
import { documentToPlainText } from "@tessera-ts/domain";

function ids() {
  let value = 0;
  return { next: () => `00000000-0000-4000-8000-${(++value).toString().padStart(12, "0")}` };
}

function open() {
  const uuid = ids();
  const graph = createGraphDatabase({ path: ":memory:", clock: { now: () => 1 }, uuid });
  return { outliner: createOutliner({ graph, uuid }) };
}

it("migration is idempotent and preserves plain text after migration", async () => {
  const { outliner } = open();
  const page = await outliner.createPage("Migrate");
  await outliner.insertBlock({ content: "first\nsecond", position: { kind: "last-child", parent: page.uuid } });
  const first = await outliner.ensureDocuments();
  const snapshot = await outliner.snapshot();
  const block = snapshot.blocks()[0]!;
  expect(first.migrated).toBeGreaterThanOrEqual(0);
  expect(block.document).toBeDefined();
  expect(documentToPlainText(block.document!)).toBe("first\nsecond");
  // Running again is a no-op: nothing is missing, same backup captured.
  const second = await outliner.ensureDocuments();
  expect(second.migrated).toBe(0);
  expect([...second.backup.keys()]).toContain(block.uuid);
});

it("rollback from the captured backup restores the prior document state", async () => {
  const { outliner } = open();
  const page = await outliner.createPage("Rollback");
  const inserted = await outliner.insertBlock({ content: "original", position: { kind: "last-child", parent: page.uuid } });
  const { backup } = await outliner.ensureDocuments();
  const before = await outliner.snapshot();
  const originalDocument = before.block(inserted.uuid).document;
  expect(originalDocument).toBeDefined();
  // Simulate an edit after migration.
  await outliner.updateBlockDocument(inserted.uuid, {
    type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "edited" }] }],
  });
  const afterEdit = await outliner.snapshot();
  expect(documentToPlainText(afterEdit.block(inserted.uuid).document!)).toBe("edited");
  // Roll back to the captured backup.
  const restored = await outliner.restoreDocuments(backup);
  expect(restored).toBeGreaterThan(0);
  const afterRestore = await outliner.snapshot();
  expect(afterRestore.block(inserted.uuid).document).toEqual(originalDocument);
});