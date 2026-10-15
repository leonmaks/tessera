import { expect, it, vi } from "vitest";
import { createEditorController } from "../../packages/editor-ui/src/index.js";

it("plain Enter adds a line inside the block and never splits", () => {
  const send = vi.fn();
  const editor = createEditorController({ send });
  editor.focus("B", 6);
  editor.key("Enter");
  expect(send).not.toHaveBeenCalled();
});

it("Shift+Enter sends a soft-break intent", () => {
  const send = vi.fn();
  const editor = createEditorController({ send });
  editor.focus("B", 6);
  editor.key("Enter", { shift: true });
  expect(send).toHaveBeenCalledWith({ kind: "soft-break", block: "B" });
});

it("Ctrl+Enter commits the pending rich document and clears focus", () => {
  const send = vi.fn();
  const editor = createEditorController({ send });
  editor.focus("B", 0);
  const document = { type: "doc", schema: 1, content: [{ type: "paragraph", content: [{ type: "text", text: "Hello world" }] }] };
  editor.setDocument("B", document);
  editor.key("Enter", { ctrl: true });
  expect(send).toHaveBeenCalledWith({ kind: "content.set", block: "B", document, text: "Hello world" });
  expect(editor.snapshot().focus).toBeUndefined();
});

it("Ctrl+Enter without a pending document issues no command", () => {
  const send = vi.fn();
  const editor = createEditorController({ send });
  editor.focus("B", 0);
  editor.key("Enter", { ctrl: true });
  expect(send).not.toHaveBeenCalled();
});

it("keeps collapse state outside graph commands", () => {
  const send = vi.fn();
  const editor = createEditorController({ send });
  editor.collapse("B");
  expect(editor.snapshot().collapsed.has("B")).toBe(true);
  expect(send).not.toHaveBeenCalled();
});
