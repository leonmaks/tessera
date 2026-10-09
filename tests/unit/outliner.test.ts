import { describe, expect, it } from "vitest";
import { createGraphDatabase } from "../../packages/graph-db/src/index.js";
import { createOutliner } from "../../packages/outliner/src/index.js";
import { asUUID } from "../../packages/domain/src/index.js";

function ids() {
  let value = 0;
  return { next: () => `00000000-0000-4000-8000-${(++value).toString().padStart(12, "0")}` };
}

function open() {
  const uuid = ids();
  const graph = createGraphDatabase({ path: ":memory:", clock: { now: () => 1 }, uuid });
  return { graph, outliner: createOutliner({ graph, uuid }) };
}

describe("outliner semantic commands", () => {
  it("inserts around an anchor and exposes immutable ordered membership", async () => {
    const { graph, outliner } = open();
    const page = await outliner.createPage("P");
    const a = await outliner.insertBlock({ content: "A", position: { kind: "last-child", parent: page.uuid } });
    await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: page.uuid } });
    await outliner.insertBlock({ content: "B", position: { kind: "after", block: a.uuid } });
    const snapshot = await outliner.snapshot();
    expect(snapshot.children(page.uuid).map(block => block.content)).toEqual(["A", "B", "C"]);
    expect(Object.isFrozen(snapshot)).toBe(true);
    await graph.close();
  });

  it("moves a subtree atomically across pages without changing UUIDs", async () => {
    const { graph, outliner } = open();
    const source = await outliner.createPage("source");
    const target = await outliner.createPage("target");
    const parent = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: source.uuid } });
    const child = await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: parent.uuid } });
    const before = graph.revision;
    await outliner.moveBlock(parent.uuid, { kind: "last-child", parent: target.uuid });
    const snapshot = await outliner.snapshot();
    expect(snapshot.block(parent.uuid)).toMatchObject({ uuid: parent.uuid, page: target.uuid, parent: target.uuid });
    expect(snapshot.block(child.uuid)).toMatchObject({ uuid: child.uuid, page: target.uuid, parent: parent.uuid });
    expect(graph.revision).toBe(before + 1);
    await graph.close();
  });

  it("rejects cycles without committing a partial graph", async () => {
    const { graph, outliner } = open();
    const page = await outliner.createPage("P");
    const parent = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: page.uuid } });
    const child = await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: parent.uuid } });
    const before = await outliner.snapshot();
    const revision = graph.revision;
    await expect(outliner.moveBlock(parent.uuid, { kind: "last-child", parent: child.uuid })).rejects.toMatchObject({ code: "OUTLINER_CYCLE" });
    expect(await outliner.snapshot()).toEqual(before);
    expect(graph.revision).toBe(revision);
    await graph.close();
  });

  it("supports indent/outdent, split/merge, deletion, grouped undo and ordered multi-move", async () => {
    const { graph, outliner } = open();
    const source = await outliner.createPage("P");
    const target = await outliner.createPage("D");
    const a = await outliner.insertBlock({ content: "A", position: { kind: "last-child", parent: source.uuid } });
    const b = await outliner.insertBlock({ content: "Hello world", position: { kind: "last-child", parent: source.uuid } });
    const c = await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: source.uuid } });
    await outliner.indent([b.uuid]);
    expect((await outliner.snapshot()).block(b.uuid).parent).toBe(a.uuid);
    await outliner.outdent([b.uuid]);
    const split = await outliner.splitBlock({ uuid: b.uuid, offset: 6 });
    expect((await outliner.snapshot()).children(source.uuid).map(block => block.content)).toEqual(["A", "Hello ", "world", "C"]);
    await outliner.mergeWithPrevious(split.right);
    await outliner.moveBlocks([a.uuid, c.uuid], { kind: "last-child", parent: target.uuid });
    expect((await outliner.snapshot()).children(target.uuid).map(block => block.content)).toEqual(["A", "C"]);
    await outliner.undo();
    expect((await outliner.snapshot()).children(source.uuid).map(block => block.content)).toEqual(["A", "Hello world", "C"]);
    await outliner.redo();
    const beforeDelete = graph.revision;
    await outliner.deleteBlock(a.uuid);
    expect((await outliner.snapshot()).children(target.uuid).map(block => block.content)).toEqual(["C"]);
    expect(graph.revision).toBe(beforeDelete + 1);
    await graph.close();
  });
});

describe("outliner page removal", () => {
  it("takes the page and every block of its subtree off the live level in one transaction", async () => {
    const { graph, outliner } = open();
    const page = await outliner.createPage("P");
    const parent = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: page.uuid } });
    const child = await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: parent.uuid } });
    const other = await outliner.createPage("Q");
    const foreign = await outliner.insertBlock({ content: "D", position: { kind: "last-child", parent: other.uuid } });
    const foreignBefore = (await outliner.snapshot()).block(foreign.uuid);
    const before = graph.revision;
    await outliner.deletePage(page.uuid);
    const snapshot = await outliner.snapshot();
    expect(snapshot.node(page.uuid)).toBeUndefined();
    expect(snapshot.node(parent.uuid)).toBeUndefined();
    expect(snapshot.node(child.uuid)).toBeUndefined();
    expect(snapshot.pages().map(entry => entry.uuid)).toEqual([other.uuid]);
    expect(snapshot.block(foreign.uuid)).toEqual(foreignBefore);
    expect(graph.revision).toBe(before + 1);
    await graph.close();
  });

  it("restores the removed page subtree with identity and order on a single undo", async () => {
    const { graph, outliner } = open();
    const page = await outliner.createPage("P");
    const first = await outliner.insertBlock({ content: "A", position: { kind: "last-child", parent: page.uuid } });
    const second = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: page.uuid } });
    const nested = await outliner.insertBlock({ content: "C", position: { kind: "last-child", parent: second.uuid } });
    const live = await outliner.snapshot();
    const before = { page, first, second, nested, children: live.children(page.uuid), nestedChildren: live.children(second.uuid) };
    await outliner.deletePage(page.uuid);
    expect((await outliner.snapshot()).pages().map(entry => entry.uuid)).not.toContain(page.uuid);
    await outliner.undo();
    const restored = await outliner.snapshot();
    expect(restored.node(page.uuid)).toMatchObject({ uuid: page.uuid, kind: "page", content: "P" });
    expect(restored.children(page.uuid).map(block => block.uuid)).toEqual(before.children.map(block => block.uuid));
    expect(restored.children(page.uuid).map(block => block.order)).toEqual(before.children.map(block => block.order));
    expect(restored.block(nested.uuid)).toMatchObject({ parent: second.uuid, page: page.uuid });
    expect(restored.children(second.uuid).map(block => block.order)).toEqual(before.nestedChildren.map(block => block.order));
    await graph.close();
  });

  it("rejects a removal that targets anything other than a live page without a graph change", async () => {
    const { graph, outliner } = open();
    const page = await outliner.createPage("P");
    const block = await outliner.insertBlock({ content: "B", position: { kind: "last-child", parent: page.uuid } });
    const before = await outliner.snapshot();
    const revision = graph.revision;
    await expect(outliner.deletePage(block.uuid)).rejects.toThrow();
    expect(await outliner.snapshot()).toEqual(before);
    expect(graph.revision).toBe(revision);
    await expect(outliner.deletePage(asUUID("00000000-0000-4000-8000-999999999999"))).rejects.toThrow();
    expect(graph.revision).toBe(revision);
    await outliner.deletePage(page.uuid);
    await expect(outliner.deletePage(page.uuid)).rejects.toThrow();
    await graph.close();
  });
});
