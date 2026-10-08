import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Extension } from "@tiptap/core";
import type { Extensions } from "@tiptap/core";
import { useEffect, type MutableRefObject, type ReactNode } from "react";
import { richDocumentToString } from "@tessera-ts/domain";
import type { Editor } from "@tiptap/core";
import type { RichDocument } from "@tessera-ts/domain";

/**
 * Keeps a rich block in the D2 canonical intra-block shape (fix-interior-edit-linebreak):
 * one paragraph whose lines are `hardBreak` nodes. Two issues in TipTap StarterKit are
 * corrected with a HIGHER priority so they never fire:
 *
 * - Plain `Enter` maps to `splitBlock` (a second paragraph); here it inserts a `hardBreak`
 *   instead, so interior edits never materialize an extra structural line break.
 * - `Mod-Enter` (Ctrl+Enter on Windows) maps to `setHardBreak` in StarterKit's HardBreak
 *   extension. That runs during the commit keypress and inserts a hard break at the caret
 *   right before `editor.getJSON()` is read, corrupting any interior edit. It is consumed as
 *   a no-op; the component's own keydown listener below performs the commit, so the committed
 *   document equals the live editor exactly.
 *
 * Shift+Enter remains a hard break (observationally equivalent to Enter).
 */
const EnterAsHardBreak = Extension.create({
  name: "enterAsHardBreak",
  priority: 1001,
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.setHardBreak(),
      "Mod-Enter": () => true,
    };
  },
});

/** A mounted TipTap editor instance; used by parents to drive formatting commands. */
export type RichEditorInstance = Editor;

/**
 * The single source of truth for the block editor's TipTap configuration
 * (TESSERA-RICH-SAVE-BOUNDARY, design D1). `code`, `link` and `underline` produce marks
 * the canonical rich-document schema cannot represent, so they are disabled AT THE SOURCE
 * instead of being allowed to create a block the graph boundary will reject. The guard in
 * tests/unit/rich-editor-mark-coverage.test.ts checks this array against the domain
 * `markSchema`; widening the editor here without widening the schema fails that guard.
 */
export function richBlockExtensions(placeholder = "Начните писать…"): Extensions {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, code: false, link: false, underline: false }),
    EnterAsHardBreak,
    Placeholder.configure({ placeholder })
  ];
}

export interface RichBlockCommit {
  readonly document: RichDocument;
  readonly text: string;
}

export interface RichBlockEditorProps {
  readonly blockId: string;
  readonly document?: RichDocument;
  readonly placeholder?: string;
  readonly focused?: boolean;
  /** Mutable ref that receives the mounted TipTap Editor so parents can drive formatting. */
  readonly editorRef?: MutableRefObject<RichEditorInstance | null>;
  /** Called whenever a local draft changes (debounced commit is handled upstream). */
  readonly onDraft?: (blockId: string, document: RichDocument, text: string) => void;
  /** Called on Ctrl+Enter — terminates editing and exits the block. */
  readonly onCommit?: (commit: RichBlockCommit) => void;
}

/**
 * A TipTap-based rich editor for a single block. The canvas held by the block is
 * the whole rich document; plain Enter inserts a hard break inside the one canonical
 * paragraph (see `EnterAsHardBreak`), Shift+Enter inserts a hard break, and Ctrl+Enter
 * confirms and exits. Drafts are view state; persistence happens upstream through
 * `block.content.set`.
 */
export function RichBlockEditor({ blockId, document, placeholder, focused, editorRef, onDraft, onCommit }: RichBlockEditorProps): ReactNode {
  const editor = useEditor({
    extensions: richBlockExtensions(placeholder),
    content: document ? (JSON.parse(richDocumentToString(document)) as never) : { type: "doc", schema: 1, content: [{ type: "paragraph", content: [] }] },
    editorProps: {
      attributes: {
        class: "rich-block",
        "aria-label": "Rich текст блока",
        "data-block": blockId,
      },
    },
    onUpdate: ({ editor }) => {
      if (editorRef) editorRef.current = editor;
      if (onDraft) onDraft(blockId, editor.getJSON() as unknown as RichDocument, editor.getText());
    },
  });

  useEffect(() => {
    const instance = editor;
    if (!instance) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      if (event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (onDraft) onDraft(blockId, instance.getJSON() as unknown as RichDocument, instance.getText());
      onCommit?.({ document: instance.getJSON() as unknown as RichDocument, text: instance.getText() });
    };
    instance.view.dom.addEventListener("keydown", keydown);
    return () => instance.view.dom.removeEventListener("keydown", keydown);
  }, [editor, blockId, onDraft, onCommit]);

  useEffect(() => {
    if (editorRef && editor) editorRef.current = editor;
  }, [editor, editorRef]);

  useEffect(() => {
    if (focused && editor) editor.commands.focus();
  }, [focused, editor]);

  return <EditorContent editor={editor} />;
}