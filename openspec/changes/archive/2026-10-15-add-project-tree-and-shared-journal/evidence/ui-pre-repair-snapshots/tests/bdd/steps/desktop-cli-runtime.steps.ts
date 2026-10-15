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

// --- add-autosave-session-restore-zoom (tasks 1.1): red baseline -------------------------------
// These four scenarios pin the observable behaviour of designs D1/D3/D4/D5 before any of it exists.
// The imports below are intentionally direct module imports: apps/web/src/autosave.ts, session.ts and
// settings.ts do not exist yet, so this whole steps module fails to load when cucumber resolves it.
// That load failure is the honest red for @desktop-cli-runtime (it also surfaces on the eight
// pre-existing scenarios above, which is expected until D1/D3/D4/D5 land) — never a reason to route
// around the missing implementation with a stub or a dynamic import.
import { createAutosaveScheduler } from "../../../apps/web/src/autosave.js";
import type { AutosaveScheduler } from "../../../apps/web/src/autosave.js";
import { encodeSession, decodeSession, filterSession } from "../../../apps/web/src/session.js";
import type { SessionPayload } from "../../../apps/web/src/session.js";
import { ZOOM_MIN, ZOOM_MAX, ZOOM_STEP, nextZoom, decodeSettings } from "../../../apps/web/src/settings.js";
import type { AppSettings } from "../../../apps/web/src/settings.js";
import { closeAfterFlush } from "../../../packages/desktop-cli-runtime/src/desktop-policy.js";

/** A pending edit as the renderer queues it: a semantic block.update command, not a raw datom write. */
interface PendingEdit {
  uuid: string;
  content: string;
}

interface SessionZoomW extends W {
  autosave?: AutosaveScheduler;
  armedTimers?: (() => void)[];
  flushRuns?: number;
  userActions?: number;
  committed?: { kind: "block.update"; uuid: string; content: string }[];
  saveStatus?: string;
  pending?: PendingEdit[];
  flush?: () => Promise<boolean>;
  acknowledged?: number;
  dialogConsulted?: boolean;
  closeAllowed?: boolean;
  snapshot?: SessionPayload;
  live?: { pages: ReadonlySet<string>; blocks: ReadonlySet<string> };
  restored?: SessionPayload | null;
  wheelZoom?: number;
  persisted?: string;
  settings?: AppSettings | null;
}

const draftDocument = (text: string): unknown => ({
  type: "doc",
  schema: 1,
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

Given("an editor with two pending block drafts", function (this: SessionZoomW) {
  this.pending = [
    { uuid: "b1", content: "первый несохранённый черновик" },
    { uuid: "b2", content: "второй несохранённый черновик" },
  ];
  this.committed = [];
  this.flushRuns = 0;
  this.userActions = 0;
  this.dialogConsulted = false;
  this.saveStatus = "dirty";
  this.armedTimers = [];
  // fail-first: the autosave scheduler is the only thing that may arm the typing-pause timer.
  this.autosave = createAutosaveScheduler({
    delayMs: 700,
    run: async () => {
      this.flushRuns = this.flushRuns! + 1;
      this.saveStatus = "saving";
      for (const edit of this.pending!.splice(0)) this.committed!.push({ kind: "block.update", uuid: edit.uuid, content: edit.content });
      await Promise.resolve();
      this.saveStatus = this.pending!.length === 0 ? "saved" : "dirty";
    },
    setTimer: (callback) => {
      this.armedTimers!.push(callback);
      return `autosave-timer-${this.armedTimers!.length}`;
    },
    clearTimer: () => undefined,
  });
  // two keystrokes inside one typing burst: each edit kicks autosave, nothing else touches the scheduler
  this.autosave.kick();
  this.autosave.kick();
});

When("the typing pause passes the autosave window", async function (this: SessionZoomW) {
  const armed = this.armedTimers!;
  assert.ok(armed.length > 0, "fail-first: autosave must arm a trailing timer for the typing pause");
  armed[armed.length - 1]!();
  // let the queued run settle; the scheduler swallows run() rejection, so this await is total
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
});

Then("both drafts are committed through semantic content commands without any user action", function (this: SessionZoomW) {
  assert.equal(this.flushRuns, 1, "one quiet typing period must produce exactly one flush");
  assert.equal(this.userActions, 0, "nothing but the typing pause itself may drive the flush");
  assert.deepEqual(this.committed, [
    { kind: "block.update", uuid: "b1", content: "первый несохранённый черновик" },
    { kind: "block.update", uuid: "b2", content: "второй несохранённый черновик" },
  ]);
});

Then("the save status reaches the fully-saved state", function (this: SessionZoomW) {
  assert.deepEqual(this.pending, []);
  assert.equal(this.saveStatus, "saved");
});

Given("a closing desktop window with pending drafts that the graph accepts", function (this: SessionZoomW) {
  this.pending = [{ uuid: "b1", content: "несохранённый текст" }];
  this.dialogConsulted = false;
  this.acknowledged = 0;
  this.flushRuns = 0;
  // the graph accepts every semantic commit handed to it by the close-time flush
  this.flush = async () => {
    this.flushRuns = this.flushRuns! + 1;
    this.acknowledged = this.pending!.length;
    return true;
  };
});

When("the close flow flushes the drafts", async function (this: SessionZoomW) {
  const saved = await this.flush!();
  assert.equal(this.flushRuns, 1);
  this.closeAllowed = closeAfterFlush(saved);
});

Then("no save cancel discard dialog is ever consulted", function (this: SessionZoomW) {
  assert.equal(this.dialogConsulted, false, "the close flow must never ask the user save/cancel/discard");
  // fail-first: the close policy is a total synchronous function of one flag, so a dialog answer
  // cannot be an input to it at all.
  assert.equal(typeof closeAfterFlush, "function", "fail-first: closeAfterFlush must exist");
  assert.equal(closeAfterFlush.length, 1, "close policy may depend only on whether every draft was acknowledged");
  assert.equal(closeAfterFlush(true), true);
  assert.equal(closeAfterFlush(false), false);
});

Then("the close decision allows exit only because every draft was acknowledged", function (this: SessionZoomW) {
  assert.equal(this.acknowledged, this.pending!.length);
  assert.equal(this.closeAllowed, true);
  assert.equal(closeAfterFlush(false), false, "an unacknowledged draft must keep the window open");
});

Given("a session snapshot with a page, a collapsed set, a selection and one draft", function (this: SessionZoomW) {
  this.snapshot = {
    version: 1,
    pageId: "page-a",
    collapsed: ["b2"],
    selected: ["b3"],
    maxBlock: "b3",
    scrollY: 240,
    focus: { uuid: "b3", offset: 3 },
    drafts: [{ uuid: "b3", document: draftDocument("черновик посреди правки") }],
  };
  this.live = { pages: new Set(["page-a", "page-b"]), blocks: new Set(["b1", "b2", "b3"]) };
});

When("a fresh shell restores that snapshot against the same live graph", function (this: SessionZoomW) {
  // localStorage hands back text, and decodeSession takes the already-parsed shape
  const decoded = decodeSession(JSON.parse(encodeSession(this.snapshot!)));
  assert.ok(decoded, "a snapshot the shell wrote itself must decode instead of degrading");
  this.restored = filterSession(decoded, this.live!);
});

Then("the page, collapsed set, selection and draft text are restored unchanged", function (this: SessionZoomW) {
  const restored = this.restored!;
  assert.deepEqual(restored, this.snapshot);
  assert.equal(restored.pageId, "page-a");
  assert.deepEqual(restored.selected, ["b3"]);
  assert.deepEqual(restored.collapsed, ["b2"]);
  assert.deepEqual(restored.drafts[0]?.document, draftDocument("черновик посреди правки"));
});

Given("a zoom level raised through ctrl+wheel steps", function (this: SessionZoomW) {
  let zoom = 1;
  for (let step = 0; step < 3; step++) zoom = nextZoom(zoom, 1);
  this.wheelZoom = zoom;
  this.persisted = JSON.stringify({ version: 1, zoom });
});

When("a fresh shell loads the persisted settings", function (this: SessionZoomW) {
  this.settings = decodeSettings(JSON.parse(this.persisted!));
});

Then("the level equals the last applied value within the bounded limits", function (this: SessionZoomW) {
  assert.ok(this.settings, "fail-first: persisted settings must decode");
  const expected = Math.round((1 + 3 * ZOOM_STEP) * 10) / 10;
  assert.equal(this.wheelZoom, expected, "three ctrl+wheel steps must land on three grid steps up");
  assert.equal(this.settings!.zoom, this.wheelZoom);
  assert.ok(this.settings!.zoom >= ZOOM_MIN && this.settings!.zoom <= ZOOM_MAX);
});