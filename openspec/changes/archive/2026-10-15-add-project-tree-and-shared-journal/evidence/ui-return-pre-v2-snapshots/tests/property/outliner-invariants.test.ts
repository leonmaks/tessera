import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createGraphDatabase } from "../../packages/graph-db/src/index.js";
import { createOutliner } from "../../packages/outliner/src/index.js";
import type { UUID } from "../../packages/domain/src/index.js";

describe("outliner invariant suite bootstrap", () => {
  it("documents the invariant set that Phase 02 must activate", () => {
    const required = [
      "unique UUIDs",
      "no parent cycles",
      "sibling order is total",
      "page membership follows ancestry",
      "move preserves subtree identity",
      "every live non-root block is reachable"
    ];

    expect(required).toHaveLength(6);
  });

  it("keeps randomized structural command sequences acyclic and page-consistent", async () => {
    await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom("insert", "indent", "outdent", "move"), { minLength: 1, maxLength: 24 }), async commands => {
      let sequence = 500;
      const uuid = { next: () => `00000000-0000-4000-8000-${(++sequence).toString().padStart(12, "0")}` };
      const graph = createGraphDatabase({ path: ":memory:", clock: { now: () => 1 }, uuid });
      const outliner = createOutliner({ graph, uuid });
      const first = await outliner.createPage("first");
      const second = await outliner.createPage("second");
      const blocks: UUID[] = [];
      for (const command of commands) {
        if (command === "insert" || blocks.length === 0) blocks.push((await outliner.insertBlock({ content: String(blocks.length), position: { kind: "last-child", parent: first.uuid } })).uuid);
        else if (command === "indent" && blocks.length > 1) await outliner.indent([blocks.at(-1)!]);
        else if (command === "outdent") await outliner.outdent([blocks.at(-1)!]);
        else await outliner.moveBlock(blocks[0]!, { kind: "last-child", parent: second.uuid });
      }
      const snapshot = await outliner.snapshot();
      for (const node of snapshot.blocks()) {
        const lineage = new Set<string>();
        let current = node;
        while (current.kind === "block") {
          expect(lineage.has(current.uuid)).toBe(false);
          lineage.add(current.uuid);
          expect(current.page).toBeDefined();
          const parent = snapshot.node(current.parent);
          expect(parent).toBeDefined();
          if (!parent || parent.kind === "page") break;
          current = parent;
        }
      }
      await graph.close();
    }), { numRuns: 30 });
  });

  it("removes a whole page at once, keeps other pages byte-identical and is undone in one step", async () => {
    await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom("insert", "indent", "nest"), { minLength: 1, maxLength: 18 }), fc.boolean(), async (commands, removeFirst) => {
      let sequence = 900;
      const uuid = { next: () => `00000000-0000-4000-8000-${(++sequence).toString().padStart(12, "0")}` };
      const graph = createGraphDatabase({ path: ":memory:", clock: { now: () => 1 }, uuid });
      const outliner = createOutliner({ graph, uuid });
      const first = await outliner.createPage("first");
      const second = await outliner.createPage("second");
      const blocks: UUID[] = [];
      for (const command of commands) {
        if (command === "insert" || blocks.length === 0) blocks.push((await outliner.insertBlock({ content: String(blocks.length), position: { kind: "last-child", parent: first.uuid } })).uuid);
        else if (command === "indent" && blocks.length > 1) await outliner.indent([blocks.at(-1)!]);
        else await outliner.insertBlock({ content: `n${blocks.length}`, position: { kind: "last-child", parent: blocks[Math.floor(blocks.length / 2)]! } });
      }
      const victim = removeFirst ? first : second;
      const survivor = removeFirst ? second : first;
      const projection = async () => (await outliner.snapshot()).blocks().map(node => JSON.stringify(node)).sort();
      const before = await outliner.snapshot();
      const victimBlocks = before.blocks().filter(node => node.page === victim.uuid).map(node => node.uuid);
      const survivorBlocksBefore = before.blocks().filter(node => node.page === survivor.uuid).map(node => JSON.stringify(node)).sort();
      const projectionBefore = before.blocks().map(node => JSON.stringify(node)).sort();
      const revision = graph.revision;
      await outliner.deletePage(victim.uuid);
      const after = await outliner.snapshot();
      expect(after.node(victim.uuid)).toBeUndefined();
      expect(after.pages().map(node => node.uuid)).not.toContain(victim.uuid);
      for (const uuidValue of victimBlocks) expect(after.node(uuidValue)).toBeUndefined();
      expect(after.blocks().filter(node => node.page === survivor.uuid).map(node => JSON.stringify(node)).sort()).toEqual(survivorBlocksBefore);
      expect(graph.revision).toBe(revision + 1);
      await outliner.undo();
      expect(await projection()).toEqual(projectionBefore);
      expect((await outliner.snapshot()).node(victim.uuid)).toMatchObject({ uuid: victim.uuid, kind: "page" });
      await graph.close();
    }), { numRuns: 25 });
  });
});
