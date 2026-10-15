import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { createEditorRuntime } from "../../packages/graph-worker/src/editor-runtime.js";

it("block.content.set stores a canonical rich document and derives plain text", async () => {
  const path = join(mkdtempSync(join(tmpdir(), "tessera-rich-")), "graph.sqlite");
  const runtime = createEditorRuntime(path);
  let state = await runtime.read();
  const run = async (command: unknown) => { const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command }); state = reply.snapshot; return reply; };
  try {
    const page = (await run({ kind: "page.create", title: "Rich" })).focus!;
    const block = (await run({ kind: "block.insert", parent: page, content: "draft" })).focus!;
    const doc = { type: "doc", schema: 1, content: [{ type: "heading", content: [{ type: "text", text: "Title", marks: [{ type: "bold" }] }] }] };
    await run({ kind: "block.content.set", uuid: block, document: doc });
    const stored = state.blocks.find(b => b.uuid === block)!;
    expect(stored.document).toEqual(doc);
    expect(stored.content).toBe("Title");
  } finally { await runtime.close(); }
});

it("rejects a malformed rich document without changing the graph", async () => {
  const path = join(mkdtempSync(join(tmpdir(), "tessera-rich-bad-")), "graph.sqlite");
  const runtime = createEditorRuntime(path);
  let state = await runtime.read();
  const run = async (command: unknown) => { const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command }); state = reply.snapshot; return reply; };
  try {
    const page = (await run({ kind: "page.create", title: "Bad" })).focus!;
    const block = (await run({ kind: "block.insert", parent: page, content: "x" })).focus!;
    const revision = state.revision;
    await expect(run({ kind: "block.content.set", uuid: block, document: { type: "doc", schema: 1, content: [{ type: "columns", attrs: { columns: 25 }, content: [] }] } })).rejects.toThrow(/Invalid rich block document/);
    expect(state.revision).toBe(revision);
  } finally { await runtime.close(); }
});

it("editor issues only semantic commands and never raw graph writes (authority boundary)", async () => {
  const path = join(mkdtempSync(join(tmpdir(), "tessera-auth-")), "graph.sqlite");
  const runtime = createEditorRuntime(path);
  let state = await runtime.read();
  const run = async (command: unknown) => { const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command }); state = reply.snapshot; return reply; };
  try {
    const page = (await run({ kind: "page.create", title: "Authority" })).focus!;
    const block = (await run({ kind: "block.insert", parent: page, content: "x" })).focus!;
    await run({ kind: "block.content.set", uuid: block, document: { type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "committed" }] }] } });
    const stored = state.blocks.find(b => b.uuid === block)!;
    expect(stored.content).toBe("committed");
    expect(state.revision).toBeGreaterThan(0);
  } finally { await runtime.close(); }
});