import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { createRuntimeRegistry } from "../../../packages/desktop-cli-runtime/src/index.js";

type Registry = ReturnType<typeof createRuntimeRegistry>;

interface DaemonSurface { invoke(command: unknown): Promise<unknown>; backup(): Promise<string>; restore(fromPath: string): Promise<void>; }
interface W {
  runtime?: Registry;
  daemon?: DaemonSurface;
  result?: { reused: boolean; owner: string };
  invokeOutput?: unknown;
  lastError?: unknown;
  snapshotPath?: string;
  owners?: Map<string, string>;
}

function runtimeWith(this: W, healthy: () => Promise<boolean>, invoke?: (command: unknown) => Promise<unknown>): Registry {
  const owners = new Map<string, string>();
  this.owners = owners;
  return createRuntimeRegistry({
    acquire: async (graph, id) => { if (owners.has(graph)) return false; owners.set(graph, id); return true; },
    release: async (graph, id) => { if (owners.get(graph) === id) owners.delete(graph); },
    healthy,
    invoke: invoke ?? (async command => (command ? { command } : { command: null })),
    backup: async () => "snapshot.sqlite"
  });
}

Given("a healthy graph daemon owns {string}", async function (this: W, graph: string) {
  this.runtime = runtimeWith.call(this, async () => true);
  await this.runtime.start(graph, "one");
});

Given("a stalled graph daemon owns {string}", async function (this: W, graph: string) {
  this.runtime = runtimeWith.call(this, async () => false);
  await this.runtime.start(graph, "one");
});

Given("a graph daemon owns {string}", async function (this: W, graph: string) {
  this.runtime = runtimeWith.call(this, async () => true);
  await this.runtime.start(graph, "one");
});

Given("a graph daemon owns {string} with a live transaction", async function (this: W, graph: string) {
  this.runtime = runtimeWith.call(this, async () => true);
  const daemon = await this.runtime.start(graph, "one");
  this.daemon = daemon as unknown as DaemonSurface;
});

When("another runtime starts {string}", async function (this: W, graph: string) {
  this.result = await this.runtime!.start(graph, "two");
});

Then("it reuses the existing graph daemon", function (this: W) {
  assert.equal(this.result!.reused, true);
});

Then("it takes over writing ownership", function (this: W) {
  assert.equal(this.result!.reused, false);
  assert.equal(this.result!.owner, "two");
});

When("it invokes a semantic block command", async function (this: W) {
  const daemon = await this.runtime!.start("graph", "one");
  this.invokeOutput = await daemon.invoke({ kind: "block.delete", uuid: "u" });
});

Then("the command is delegated to the graph port", function (this: W) {
  assert.deepEqual(this.invokeOutput, { command: { kind: "block.delete", uuid: "u" } });
});

When("it invokes a raw datom mutation", async function (this: W) {
  const daemon = await this.runtime!.start("graph", "one");
  try { await daemon.invoke({ kind: "raw.datom" }); this.lastError = undefined; } catch (error) { this.lastError = error; }
});

Then("the mutation is rejected", function (this: W) {
  assert.ok(this.lastError, "raw datom mutation should be rejected");
});

When("the daemon produces a backup snapshot", async function (this: W) {
  const daemon = await this.runtime!.start("graph", "one");
  this.daemon = daemon as unknown as DaemonSurface;
  this.snapshotPath = await this.daemon.backup();
});

Then("the snapshot restores a current graph with its committed facts", async function (this: W) {
  assert.ok(this.snapshotPath, "a backup snapshot path should be produced");
  // fail-first: restore() is not yet surfaced on the daemon (Phase 09 task 7.2).
  assert.equal(typeof (this.daemon as { restore?: unknown }).restore, "function", "daemon restore surface is not implemented yet");
});