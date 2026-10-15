import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { parseRichDocument, richDocumentToString, documentToPlainText } from "@tessera-ts/domain";
import { createEditorController } from "../../../packages/editor-ui/src/index.js";
import type { EditorIntent } from "../../../packages/editor-ui/src/index.js";

interface World { document?: unknown; parsed?: unknown; text?: string; editor?: ReturnType<typeof createEditorController>; intents?: EditorIntent[]; focusBlock?: string; }
function setup(world: World): { editor: ReturnType<typeof createEditorController>; intents: EditorIntent[] } {
  if (!world.intents) world.intents = [];
  if (!world.editor) world.editor = createEditorController({ send: intent => { void world.intents!.push(intent); } });
  return { editor: world.editor, intents: world.intents };
}

Given("a rich document containing an unknown future block node", function (this: World) {
  this.document = { type: "doc", schema: 1, content: [{ type: "widget-v2", key: "x" }] };
});
When("the document is parsed and serialized", function (this: World) {
  const parsed = parseRichDocument(this.document);
  this.parsed = JSON.parse(richDocumentToString(parsed));
});
Then("the unknown node SHALL be present verbatim in the output", function (this: World) {
  assert.deepEqual((this.parsed as { content: unknown[] }).content[0], { type: "widget-v2", key: "x" });
});

Given("a rich document with a known paragraph, an opaque node, and another known paragraph", function (this: World) {
  this.document = {
    type: "doc", schema: 1,
    content: [
      { type: "paragraph", content: [{ type: "text", text: "a" }] },
      { type: "widget-v2", key: "x" },
      { type: "paragraph", content: [{ type: "text", text: "b" }] }
    ]
  };
});
When("the plain text is derived", function (this: World) {
  this.text = documentToPlainText(parseRichDocument(this.document));
});
Then("the plain text SHALL contain only the known paragraphs' text", function (this: World) {
  assert.equal(this.text, "a\nb");
});

Given("a focused editor block holding inner list content", function (this: World) {
  setup(this).editor.focus("B", 0);
  setup(this).editor.setDocument("B", {
    type: "doc", schema: 1,
    content: [{ type: "paragraph", content: [{ type: "text", text: "- item one" }] }]
  });
});
When("the editor confirms the block with Ctrl+Enter", function (this: World) {
  setup(this).editor.key("Enter", { ctrl: true });
});
Then("it sends a content.set intent for that block", function (this: World) {
  const { intents } = setup(this);
  assert.equal(intents.length, 1);
  assert.equal(intents[0]!.kind, "content.set");
  assert.equal((intents[0] as { block: string }).block, "B");
});
Then("it sends no split or insert command", function (this: World) {
  assert.deepEqual(setup(this).intents.map(i => i.kind), ["content.set"]);
});

Given("a focused editor block with a logical caret position", function (this: World) {
  setup(this).editor.focus("block-A", 4);
  this.focusBlock = "block-A";
});
When("focus is restored to the same block identity", function (this: World) {
  setup(this).editor.focus("block-A", 4);
});
Then("focus SHALL target that block at the logical position", function (this: World) {
  assert.deepEqual(setup(this).editor.snapshot().focus, { block: "block-A", offset: 4 });
});