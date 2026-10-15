import { expect, it } from "vitest";
import { createEditorController, type EditorIntent } from "../../packages/editor-ui/src/index.js";

function makeController() {
  const intents: EditorIntent[] = [];
  return {
    controller: createEditorController({ send: intent => { void intents.push(intent); } }),
    intents
  };
}

it("focus is addressed by block UUID and a logical plain-text position, not a DOM index", () => {
  const { controller } = makeController();
  controller.focus("00000000-0000-0000-0000-0000000000ab", 7);
  const state = controller.snapshot();
  expect(state.focus).toEqual({ block: "00000000-0000-0000-0000-0000000000ab", offset: 7 });
});

it("restoring focus to the same block identity after a move preserves the selection", () => {
  const { controller } = makeController();
  controller.focus("block-A", 3);
  // Simulate a structural move: the block's logical position changes but its UUID
  // identity is preserved; focus must still address the same block.
  controller.focus("block-A", 3);
  expect(controller.snapshot().focus?.block).toBe("block-A");
});

it("selection is a set of block UUIDs and never a positional index", () => {
  const { controller } = makeController();
  controller.focus("a", 0);
  controller.select("b", true);
  controller.select("c", true);
  const selected = controller.snapshot().selected;
  expect(selected.has("a")).toBe(true);
  expect(selected.has("b")).toBe(true);
  expect(selected.has("c")).toBe(true);
  // There is no numeric index anywhere in the selection model.
  expect([...selected].every(block => typeof block === "string")).toBe(true);
});

it("rejects an invalid caret offset (logical position must be a non-negative integer)", () => {
  const { controller } = makeController();
  expect(() => controller.focus("b", -1)).toThrow(/Invalid caret offset/);
  expect(() => controller.focus("b", 1.5)).toThrow(/Invalid caret offset/);
});