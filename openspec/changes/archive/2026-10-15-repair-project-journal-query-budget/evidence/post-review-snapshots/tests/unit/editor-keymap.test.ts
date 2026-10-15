import { expect, it } from "vitest";
import { createEditorController } from "../../packages/editor-ui/src/index.js";
import type { EditorIntent } from "../../packages/editor-ui/src/index.js";

function setup() {
  const intents: EditorIntent[] = [];
  const controller = createEditorController({ send: intent => { intents.push(intent); } });
  return { controller, intents };
}

const pendingDoc = { type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }] };

it("plain Enter adds a line inside the block and sends no command", () => {
  const { controller, intents } = setup();
  controller.focus("B", 6);
  controller.key("Enter");
  expect(intents).toEqual([]);
});

it("Ctrl+Enter commits the pending rich document through content.set", () => {
  const { controller, intents } = setup();
  controller.focus("B", 0);
  controller.setDocument("B", pendingDoc);
  controller.key("Enter", { ctrl: true });
  expect(intents).toEqual([
    { kind: "content.set", block: "B", document: pendingDoc, text: "Hello world" },
  ]);
  // Focus leaves the block after commit.
  expect(controller.snapshot().focus).toBeUndefined();
});

it("Shift+Enter sends a soft-break intent", () => {
  const { controller, intents } = setup();
  controller.focus("B", 6);
  controller.key("Enter", { shift: true });
  expect(intents).toEqual([{ kind: "soft-break", block: "B" }]);
});

it("Backspace merges with the previous block", () => {
  const { controller, intents } = setup();
  controller.focus("B", 0);
  controller.key("Backspace");
  expect(intents).toEqual([{ kind: "merge-previous", block: "B" }]);
});

it("Delete removes the current block", () => {
  const { controller, intents } = setup();
  controller.focus("B", 0);
  controller.key("Delete");
  expect(intents).toEqual([{ kind: "delete", block: "B" }]);
});

it("Tab indents the selected block set and Shift+Tab outdents", () => {
  const { controller, intents } = setup();
  controller.focus("A", 0);
  controller.select("B", true);
  controller.key("Tab");
  expect(intents).toEqual([{ kind: "indent", blocks: ["A", "B"] }]);
  controller.key("Tab", { shift: true });
  expect(intents[1]).toEqual({ kind: "outdent", blocks: ["A", "B"] });
});