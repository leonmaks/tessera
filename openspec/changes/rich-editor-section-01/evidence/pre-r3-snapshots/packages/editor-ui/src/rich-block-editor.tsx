import { useEditor, EditorContent, type UseEditorOptions } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Extension } from "@tiptap/core";
import type { Extensions } from "@tiptap/core";
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { richDocumentToString } from "@tessera-ts/domain";
import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { TableKit, TableCell, TableHeader } from '@tiptap/extension-table';
import { canonicalDocumentToEditor } from './rich-document-adapter.js';
import { articlePasteExtension, undoImmediateArticlePaste } from './article-paste.js';
import { isSafeRichHref } from '@tessera-ts/domain';
import type { RichDocument } from "@tessera-ts/domain";
import {richSectionExtensions,sectionDocumentForEditor,sectionDocumentFromEditor,sectionAtSelection,sectionEditHistoryKey} from './rich-section-extension.js';
import {parseRichDocument,editorDocumentToCanonical,stableJson} from '@tessera-ts/domain';

/**
 * Maps a logical plain-text caret offset onto a ProseMirror text position. The logical space is the
 * block's inline plain run — a hard break is one character there, exactly like `\n` on screen — so
 * the caller (a click point measured over the read-only surface, a command reply, a restored
 * session) never has to know anything about the document tree. An offset past the last character
 * resolves to `"end"` rather than to a position `TextSelection.create` would refuse.
 *
 * Known bound: the domain projection also charges one character per boundary between top-level
 * blocks (`PARAGRAPH_SEPARATOR`), which this walk does not charge. A block made of several
 * paragraphs — reachable through paste or import, never through the editor's own keys, which add
 * hard breaks — therefore resolves one position late per preceding boundary.
 */
export function textOffsetToPosition(doc: PMNode, offset: number): number | "end" {
  let remaining = offset;
  let target = -1;
  doc.descendants((node, position) => {
    if (target >= 0) return false;
    if (node.isText) {
      if (remaining <= node.nodeSize) {
        target = position + remaining;
        return false;
      }
      remaining -= node.nodeSize;
      return false;
    }
    if (node.type.name === "hardBreak") {
      if (remaining === 0) {
        target = position;
        return false;
      }
      remaining -= 1;
    }
    return true;
  });
  return target >= 0 ? target : "end";
}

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
 * `Ctrl+Home` / `Ctrl+End` inside one block (TESSERA-CARET-JUMPS-TO-START). Neither TipTap nor
 * ProseMirror binds them, and Chromium does not run its own move-to-start-of-content action inside a
 * contenteditable, so both keys were silent: pressing `Ctrl+Home` left the caret exactly where it
 * was. The pinned interior-edit suite only exposes that once the caret is no longer parked at the
 * start of the block by accident. Plain `Home`/`End` stay with the browser — measured to move.
 */
const BlockNavigation = Extension.create({
  name: "blockNavigation",
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      "Mod-Home": ({ editor }) => editor.commands.setTextSelection(TextSelection.atStart(editor.state.doc)),
      "Mod-End": ({ editor }) => editor.commands.setTextSelection(TextSelection.atEnd(editor.state.doc))
    };
  }
});

/**
 * The single source of truth for the block editor's TipTap configuration
 * (TESSERA-RICH-SAVE-BOUNDARY, design D1). Link/code now have a canonical representation;
 * underline remains disabled until it has one. The guard in
 * tests/unit/rich-editor-mark-coverage.test.ts checks this array against the domain
 * `markSchema`; widening the editor here without widening the schema fails that guard.
 */
const legacyWidth = {default:null,parseHTML:(element:HTMLElement)=>Number(element.getAttribute('data-tessera-width'))||null,renderHTML:(attrs:Record<string,unknown>)=>typeof attrs.width==='number'?{'data-tessera-width':attrs.width}:{}};
export function richBlockExtensions(placeholder = "Начните писать…", onPasteError: (message:string)=>void = ()=>{}): Extensions {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, link: {openOnClick:false,autolink:false,isAllowedUri:isSafeRichHref}, underline: false }),
    TableKit.configure({table:{resizable:false,renderWrapper:true},tableCell:false,tableHeader:false}),
    TableCell.extend({addAttributes(){return {...this.parent?.(),width:legacyWidth};}}),
    TableHeader.extend({addAttributes(){return {...this.parent?.(),width:legacyWidth};}}),
    articlePasteExtension(onPasteError),
    ...richSectionExtensions(onPasteError),
    EnterAsHardBreak,
    BlockNavigation,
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
  /** Authoritative content only, so a dirty section action can undo locally before acknowledgement. */
  readonly acknowledgedDocument?: RichDocument;
  readonly placeholder?: string;
  readonly focused?: boolean;
  /**
   * Logical plain-text caret offset to place the caret at when this editor takes focus. Absent
   * means "just take focus" — the caller has no position to claim (a keyboard activation onto an
   * already-known spot), and the mount default stays.
   */
  readonly caret?: number | undefined;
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
export function RichBlockEditor({ blockId, document, acknowledgedDocument, placeholder, focused, caret, editorRef, onDraft, onCommit }: RichBlockEditorProps): ReactNode {
  const [pasteError,setPasteError]=useState('');
  // The options object is built once per mount and handed to useEditor unchanged forever after.
  // TipTap's useEditor compares the options it was last given against the live editor on EVERY parent
  // render, and on a mismatch calls Editor.setOptions — which ends in `view.updateState(this.state)`,
  // a full ProseMirror DOM resync under the person's fingers. This component re-renders whenever the
  // graph publishes (an autosave echo, the idle poll), so fresh closures per render used to force that
  // resync repeatedly behind an open editing pass; the callbacks are read through refs instead, and
  // the mount stays byte-identical between renders.
  const onDraftRef = useRef(onDraft);
  const editorRefSlot = useRef(editorRef);
  const acknowledgedRef=useRef(acknowledgedDocument??document);
  acknowledgedRef.current=acknowledgedDocument??document;
  useEffect(() => { onDraftRef.current = onDraft; editorRefSlot.current = editorRef; });
  const [editorOptions] = useState<UseEditorOptions>(() => ({
    extensions: richBlockExtensions(placeholder,setPasteError),
    content: document ? (sectionDocumentForEditor(canonicalDocumentToEditor(JSON.parse(richDocumentToString(document)))) as never) : { type: "doc", content: [{ type: "paragraph", content: [] }] },
    editorProps: {
      attributes: {
        class: "rich-block",
        "aria-label": "Rich текст блока",
        "data-block": blockId,
      },
    },
    onUpdate: ({ editor }) => {
      if (editorRefSlot.current) editorRefSlot.current.current = editor;
      if (onDraftRef.current) onDraftRef.current(blockId, sectionDocumentFromEditor(editor.getJSON()) as RichDocument, editor.getText());
    },
  }));
  const editor = useEditor(editorOptions);

  useEffect(()=>{if(!editor)return;const undo=(event:Event)=>{if(undoImmediateArticlePaste(editor)){event.preventDefault();return;}if(!sectionAtSelection(editor.state)&&!sectionEditHistoryKey.getState(editor.state))return;try{const live=parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(editor.getJSON())));if(acknowledgedRef.current&&stableJson(live)!==stableJson(acknowledgedRef.current)&&editor.commands.undo())event.preventDefault();}catch{/* Unsupported content remains recoverable through the established shared path. */}};const click=(event:MouseEvent)=>{const link=event.target instanceof Element?event.target.closest('a'):null;if(link&&(event.ctrlKey||event.metaKey)&&isSafeRichHref(link.getAttribute('href'))){event.preventDefault();window.open(link.getAttribute('href')!,'_blank','noopener,noreferrer');}};editor.view.dom.addEventListener('tessera:undo-paste',undo);editor.view.dom.addEventListener('click',click);return()=>{editor.view.dom.removeEventListener('tessera:undo-paste',undo);editor.view.dom.removeEventListener('click',click);};},[editor]);
  useEffect(()=>{if(!editor||!acknowledgedDocument||!sectionEditHistoryKey.getState(editor.state))return;try{const live=parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(editor.getJSON())));if(stableJson(live)===stableJson(acknowledgedDocument))editor.view.dispatch(editor.state.tr.setMeta(sectionEditHistoryKey,false).setMeta('addToHistory',false));}catch{/* Invalid drafts are not acknowledged. */}},[editor,acknowledgedDocument]);

  useEffect(() => {
    const instance = editor;
    if (!instance) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      if (event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (event.target instanceof Element && event.target.closest('button')) return;
      if (onDraft) onDraft(blockId, sectionDocumentFromEditor(instance.getJSON()) as RichDocument, instance.getText());
      onCommit?.({ document: sectionDocumentFromEditor(instance.getJSON()) as RichDocument, text: instance.getText() });
    };
    instance.view.dom.addEventListener("keydown", keydown);
    return () => instance.view.dom.removeEventListener("keydown", keydown);
  }, [editor, blockId, onDraft, onCommit]);

  useEffect(() => {
    if (editorRef && editor) editorRef.current = editor;
  }, [editor, editorRef]);

  useEffect(() => {
    if (!focused || !editor) return;
    editor.commands.focus(caret === undefined ? null : textOffsetToPosition(editor.state.doc, caret));
  }, [focused, caret, editor]);

  return <><EditorContent editor={editor} />{pasteError&&<div className="article-paste-error" role="alert">{pasteError}</div>}</>;
}
