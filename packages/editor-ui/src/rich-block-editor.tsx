import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, type MutableRefObject, type ReactNode } from "react";
import { richDocumentToString } from "@tessera-ts/domain";
import type { Editor } from "@tiptap/core";
import type { RichDocument } from "@tessera-ts/domain";

/** A mounted TipTap editor instance; used by parents to drive formatting commands. */
export type RichEditorInstance = Editor;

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
 * the whole rich document; plain Enter adds a new paragraph line inside the same
 * block, Shift+Enter inserts a hard break, and Ctrl+Enter confirms and exits.
 * Drafts are view state; persistence happens upstream through `block.content.set`.
 */
export function RichBlockEditor({ blockId, document, placeholder, focused, editorRef, onDraft, onCommit }: RichBlockEditorProps): ReactNode {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] } }),
      Placeholder.configure({ placeholder: placeholder ?? "Начните писать…" }),
    ],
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