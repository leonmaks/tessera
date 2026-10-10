import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { createEditorController } from "../../../packages/editor-ui/src/index.js";
import type { EditorIntent } from "../../../packages/editor-ui/src/index.js";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
interface World { editor?: ReturnType<typeof createEditorController>; intents?: EditorIntent[]; reloads?: string[]; spawned?: { status: number; stdout: string; stderr: string }; spawnedSaveBoundary?: { status: number; stdout: string; stderr: string }; spawnedCaret?: { status: number; stdout: string; stderr: string }; }
function setup(world: World): { editor: ReturnType<typeof createEditorController>; intents: EditorIntent[] } { if (!world.intents) world.intents = []; if (!world.editor) world.editor = createEditorController({ send: intent => { world.intents!.push(intent); }, reloadChildren: parent => { (world.reloads ??= []).push(parent); } }); return { editor: world.editor, intents: world.intents }; }
Given("a focused editor block {string} with content {string} and caret {int}", function (this: World, block: string, _content: string, offset: number) { setup(this).editor.focus(block, offset); });
When("the editor receives the plain Enter key", function (this: World) { setup(this).editor.key("Enter"); });
Then("no block command is sent", function (this: World) { assert.deepEqual(setup(this).intents, []); });
Given("the editor holds a rich document for {string}", function (this: World, block: string) { setup(this).editor.setDocument(block, { type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }] }); });
When("the editor receives Ctrl+Enter", function (this: World) { setup(this).editor.key("Enter", { ctrl: true }); });
Then("it sends a content.set intent for block {string}", function (this: World, block: string) { assert.equal(setup(this).intents.length, 1); assert.equal(setup(this).intents[0]!.kind, "content.set"); assert.equal((setup(this).intents[0] as { block: string }).block, block); });
When("the editor receives Shift+Enter", function (this: World) { setup(this).editor.key("Enter", { shift: true }); });
Then("it sends a soft-break intent for block {string}", function (this: World, block: string) { assert.deepEqual(setup(this).intents, [{ kind: "soft-break", block }]); });
Given("an expanded editor block {string} with descendants", function (this: World, block: string) { setup(this).editor.focus(block, 0); });
When("the editor collapses block {string}", function (this: World, block: string) { setup(this).editor.collapse(block); });
Then("descendants of {string} are hidden without a graph command", function (this: World, block: string) { const state = setup(this); assert.equal(state.editor.snapshot().collapsed.has(block), true); assert.deepEqual(state.intents, []); });
Given("editor blocks {string} and {string} are selected", function (this: World, first: string, second: string) { const editor = setup(this).editor; editor.focus(first, 0); editor.select(second, true); });
When("the editor receives the Tab key", function (this: World) { setup(this).editor.key("Tab"); });
Then("it sends indent intent for blocks {string}", function (this: World, blocks: string) { assert.deepEqual(setup(this).intents, [{ kind: "indent", blocks: blocks.split(",") }]); });
Given("an editor with a stale-child reload gateway", function (this: World) { setup(this); });
When("the editor receives a stale child patch for {string}", function (this: World, parent: string) { setup(this).editor.requestReload(parent, true); });
Then("it requests a child reload for {string}", function (this: World, parent: string) { assert.deepEqual(this.reloads, [parent]); });

// Shipped-surface acceptance for the open finding TESSERA-INTERIOR-EDIT-LINEBREAK
// (fix-interior-edit-linebreak). Reuse the real black-box e2e driver, not a mocked controller: spawn the
// interior-edit spec and assert BOTH exit code 0 AND that one named scenario actually executed ("Running 1
// test"), so a renamed or unexecuted test can never turn this BDD gate green silently.
When("the shipped editor interior-edit scenario {string} runs", { timeout: 120000 }, function (this: World, scenario: string) {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const run = spawnSync(process.execPath, [cli, "test", "--config", "playwright.config.ts", "tests/e2e/interior-edit.spec.ts", "--grep", scenario], { windowsHide: true, encoding: "utf8", timeout: 110000 });
  assert.match(`${run.stdout}\n${run.stderr}`, /Running 1 test/, "interior-edit scenario did not execute (got: " + `${run.stdout}\n${run.stderr}`.slice(0, 400) + ")");
  this.spawned = { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
});
Then("the shipped editor interior-edit contract passes", function (this: World) {
  assert.equal(this.spawned?.status, 0, `interior-edit e2e run exited ${this.spawned?.status}\n${this.spawned?.stdout}\n${this.spawned?.stderr}`);
});

// Shipped-surface acceptance for the open finding TESSERA-RICH-SAVE-BOUNDARY
// (fix-rich-save-boundary-and-layout): spawn the rich-save-boundary e2e spec and assert BOTH
// exit code 0 AND that the one named scenario executed ("Running 1 test").
When("the shipped editor save-boundary scenario {string} runs", { timeout: 120000 }, function (this: World, scenario: string) {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const run = spawnSync(process.execPath, [cli, "test", "--config", "playwright.config.ts", "tests/e2e/rich-save-boundary.spec.ts", "--grep", scenario], { windowsHide: true, encoding: "utf8", timeout: 110000 });
  assert.match(`${run.stdout}\n${run.stderr}`, /Running 1 test/, "save-boundary scenario did not execute (got: " + `${run.stdout}\n${run.stderr}`.slice(0, 400) + ")");
  this.spawnedSaveBoundary = { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
});
Then("the shipped editor save-boundary contract passes", function (this: World) {
  assert.equal(this.spawnedSaveBoundary?.status, 0, `save-boundary e2e run exited ${this.spawnedSaveBoundary?.status}\n${this.spawnedSaveBoundary?.stdout}\n${this.spawnedSaveBoundary?.stderr}`);
});

// Shipped-surface acceptance for the open finding TESSERA-CARET-JUMPS-TO-START: the caret is proven
// over the served host — through a background autosave commit and through a pointer click — by
// spawning the caret-stability spec and asserting BOTH exit code 0 AND that the one named scenario
// executed ("Running 1 test").
When("the shipped editor caret-stability scenario {string} runs", { timeout: 120000 }, function (this: World, scenario: string) {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  // `--grep` is matched as a regular expression while the feature names the scenario literally, and
  // these titles carry key names ("Ctrl+Home") — unescaped, the plus would quantify the "l" and the
  // spawn would silently run nothing instead of the named scenario.
  const pattern = scenario.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const run = spawnSync(process.execPath, [cli, "test", "--config", "playwright.config.ts", "tests/e2e/caret-stability.spec.ts", "--grep", pattern], { windowsHide: true, encoding: "utf8", timeout: 110000 });
  assert.match(`${run.stdout}\n${run.stderr}`, /Running 1 test/, "caret-stability scenario did not execute (got: " + `${run.stdout}\n${run.stderr}`.slice(0, 400) + ")");
  this.spawnedCaret = { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
});
Then("the shipped editor caret-stability contract passes", function (this: World) {
  assert.equal(this.spawnedCaret?.status, 0, `caret-stability e2e run exited ${this.spawnedCaret?.status}\n${this.spawnedCaret?.stdout}\n${this.spawnedCaret?.stderr}`);
});
