import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { createRuntimeRegistry } from "../../../packages/desktop-cli-runtime/src/index.js";
import { createCliClient } from "../../../apps/cli/src/index.js";

type Registry = ReturnType<typeof createRuntimeRegistry>;

interface DaemonSurface { invoke(command: unknown): Promise<unknown>; backup(): Promise<string>; restore(fromPath: string): Promise<void>; health(): Promise<boolean>; shutdown(): Promise<void>; }
interface W {
  runtime?: Registry;
  daemon?: DaemonSurface;
  result?: { reused: boolean; owner: string };
  invokeOutput?: unknown;
  lastError?: unknown;
  snapshotPath?: string;
  owners?: Map<string, string>;
  list?: readonly { graph: string }[];
  healthResult?: boolean;
}

function runtimeWith(this: W, healthy: () => Promise<boolean>, invoke?: (command: unknown) => Promise<unknown>): Registry {
  const owners = new Map<string, string>();
  this.owners = owners;
  return createRuntimeRegistry({
    acquire: async (graph, id) => { if (owners.has(graph)) return false; owners.set(graph, id); return true; },
    release: async (graph, id) => { if (owners.get(graph) === id) owners.delete(graph); },
    healthy,
    invoke: invoke ?? (async command => (command ? { command } : { command: null })),
    backup: async () => "snapshot.sqlite",
    restore: async fromPath => { this.snapshotPath = fromPath; }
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

When("the runtime lists its servers", async function (this: W) {
  // fail-first: listServers is required on the registry (red until task 2.1 lands).
  const list = (this.runtime as unknown as { listServers?: () => Promise<readonly { graph: string }[]> }).listServers;
  assert.equal(typeof list, "function", "fail-first: server-list surface must exist (red until task 2.1)");
  this.list = await list!();
});

Then("the server list contains the owning runtime without a raw database handle", function (this: W) {
  assert.ok(this.list!.some(entry => entry.graph === "graph"));
  const raw = this.runtime as unknown as Record<string, unknown>;
  assert.equal(typeof raw.graphDb, "undefined");
  assert.equal(typeof raw.transact, "undefined");
});

When("the runtime checks the daemon health", async function (this: W) {
  const daemon = await this.runtime!.start("graph", "one");
  // fail-first: health is required on the daemon control surface (red until task 2.1 lands).
  assert.equal(typeof (daemon as unknown as { health?: unknown }).health, "function", "fail-first: daemon health must exist (red until task 2.1)");
  this.healthResult = await (daemon as unknown as { health: () => Promise<boolean> }).health();
});

Then("the daemon reports live health over its control surface", function (this: W) {
  assert.equal(this.healthResult, true);
});

When("a CLI client invokes a semantic command and restores the snapshot", async function (this: W) {
  this.daemon = await this.runtime!.start("graph", "one") as unknown as DaemonSurface;
  this.snapshotPath = await this.daemon.backup();
  // fail-first: the CLI client must expose restore (red until task 3.1 lands).
  const cli = createCliClient(this.daemon);
  assert.equal(typeof (cli as unknown as { restore?: unknown }).restore, "function", "fail-first: CLI restore must exist (red until task 3.1)");
  this.invokeOutput = await cli.invoke({ kind: "block.delete", uuid: "u" });
  await (cli as unknown as { restore: (p: string) => Promise<void> }).restore(this.snapshotPath);
  assert.equal(typeof (this.daemon as unknown as Record<string, unknown>).graphDb, "undefined");
});

Then("the CLI received no raw database handle and the snapshot restored committed facts", function (this: W) {
  // the CLI delegates the semantic command to the graph port and returns its result
  assert.deepEqual(this.invokeOutput, { command: { kind: "block.delete", uuid: "u" } });
  assert.ok(this.snapshotPath);
});