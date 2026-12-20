import { useEditor, EditorContent, type UseEditorOptions } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Extension } from "@tiptap/core";
import type { Extensions,EditorEvents } from "@tiptap/core";
import { useEffect, useRef, useState, startTransition,type MutableRefObject, type ReactNode } from "react";
import { richDocumentToString } from "@tessera-ts/domain";
import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { TableKit, Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { canonicalDocumentToEditor,editorDocumentToCanonical } from './rich-document-adapter.js';
import {richTableOpaque,richTableKeys,richTableListAttributes,tableHistoryKey,tableEditMeta,richTableAtSelection,RichTableView} from './rich-table-extension.js';
import {richTableClipboardExtension} from './rich-table-clipboard.js';
import {canonicalRichTableDocument,tableCaretToPosition,type RichTableCaret} from './rich-table-selection.js';
import { articlePasteExtension, undoImmediateArticlePaste } from './article-paste.js';
import { isSafeRichHref } from '@tessera-ts/domain';
import type { RichDocument } from "@tessera-ts/domain";
import {richSectionExtensions,sectionDocumentForEditor,sectionDocumentFromEditor,sectionAtSelection,sectionEditHistoryKey,emptyRowCaretToPosition,type RichEmptyRowCaret} from './rich-section-extension.js';
import {parseRichDocument,stableJson} from '@tessera-ts/domain';
import {setRowStyle} from './rich-section-style.js';
import {richTypographyMarks} from './rich-typography.js';
import {nativeEmptyRowNavigation} from './rich-vertical-navigation.js';
import {richTableViewExtension,richTableSortMeta,type RichTableViewOptions} from './rich-table-view-extension.js';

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

/** Let the native schema share its defaults instead of allocating equal attrs per cell.
 * Preserve every nondefault/unknown attribute and leave opaque payloads untouched. */
export function richEditorMountDocument(value:unknown):unknown{
 if(!value||typeof value!=='object'||Array.isArray(value))return value;
 const node=value as Record<string,unknown>,out={...node};
 if(Array.isArray(node.content))out.content=node.content.map(richEditorMountDocument);
 const attrs=node.attrs;
 if(node.type==='tableCell'&&attrs&&typeof attrs==='object'&&!Array.isArray(attrs)){
  const cell=attrs as Record<string,unknown>;
  if(cell.colspan===1&&cell.rowspan===1&&cell.colwidth===null&&(!Object.hasOwn(cell,'width')||cell.width===null)&&Object.keys(cell).every(key=>['colspan','rowspan','colwidth','width'].includes(key)))delete out.attrs;
 }
 return out;
}

/** Called after the complete transaction filter accepted the immutable native document.
 * Retain canonical table rows instead of serializing the entire table again per key. */
export function richEditorDraftDocument(document:PMNode):RichDocument{
 let table=false;document.forEach(node=>{if(node.type.name==='table')table=true;});
 return table?canonicalRichTableDocument(document):parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(document.toJSON())));
}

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
const RowStyleShortcuts=Extension.create({
  name:'rowStyleShortcuts',priority:2100,
  addKeyboardShortcuts(){return Object.fromEntries([0,1,2,3,4,5,6].map(level=>[`Mod-Alt-${level}`,()=>{
    if(this.editor.isEditable)setRowStyle(this.editor.state,level,tr=>this.editor.view.dispatch(tr));
    // Invalid/multirow targets must not fall through to StarterKit's broader heading command.
    return true;
  }]));}
});
export function richBlockExtensions(placeholder = "Начните писать…", onPasteError: (message:string)=>void = ()=>{}, initialSectionDisclosure?: ReadonlyMap<string, boolean>, onSectionToggle?: () => void, tableViewAdapter?:RichTableViewOptions): Extensions {
  return [
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, link: {openOnClick:false,autolink:false,isAllowedUri:isSafeRichHref}, underline: false }),
    TableKit.configure({table:false,tableCell:false,tableHeader:false,tableRow:false}),
    Table.extend({addAttributes(){return{...this.parent?.(),tesseraHeaderRows:{default:null,parseHTML:()=>null,renderHTML:()=>({})},tesseraHeaderColumns:{default:null,parseHTML:()=>null,renderHTML:()=>({})},tesseraTableAttrsPresent:{default:null,parseHTML:()=>null,renderHTML:()=>({})},tesseraTableOriginalAttrs:{default:null,parseHTML:()=>null,renderHTML:()=>({})}};}}).configure({resizable:false,renderWrapper:true,cellMinWidth:110,View:RichTableView}),
    TableRow.extend({addAttributes(){return{...this.parent?.(),tesseraHeaderRow:{default:null,parseHTML:(element:HTMLElement)=>element.children.length>0&&[...element.children].every(cell=>cell.tagName==='TH'&&cell.getAttribute('scope')==='row')?false:null,renderHTML:()=>({})}};}}),
    TableCell.extend({addAttributes(){return {...this.parent?.(),width:legacyWidth};}}),
    TableHeader.extend({addAttributes(){return {...this.parent?.(),width:legacyWidth,scope:{default:null,parseHTML:(element:HTMLElement)=>element.getAttribute('scope'),renderHTML:(attrs:Record<string,unknown>)=>attrs.scope==='row'||attrs.scope==='col'?{scope:attrs.scope}:{}}};}}),
    richTableOpaque,
    richTableViewExtension.configure({adapter:tableViewAdapter}),
    richTableKeys.configure({onError:onPasteError}),
    richTableListAttributes,
    richTableClipboardExtension(onPasteError),
    articlePasteExtension(onPasteError),
    ...richSectionExtensions(onPasteError, initialSectionDisclosure, onSectionToggle),
    ...richTypographyMarks(),
    nativeEmptyRowNavigation,
    RowStyleShortcuts,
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
  readonly onReady?:(editor:RichEditorInstance)=>void;
  readonly tableViewAdapter?:RichTableViewOptions;
  readonly blockId: string;
  readonly document?: RichDocument;
  /** Authoritative content only, so a dirty section action can undo locally before acknowledgement. */
  readonly acknowledgedDocument?: RichDocument;
  readonly placeholder?: string;
  readonly focused?: boolean;
  /** Local disclosure inherited from the reading surface at mount. */
  readonly initialSectionDisclosure?: ReadonlyMap<string, boolean> | undefined;
  /** Called after a user changes local section disclosure. */
  readonly onSectionToggle?: () => void;
  /**
   * Logical plain-text caret offset to place the caret at when this editor takes focus. Absent
   * means "just take focus" — the caller has no position to claim (a keyboard activation onto an
   * already-known spot), and the mount default stays.
   */
  readonly caret?: number | undefined;
  /** One-shot address of a blank row clicked in the reader. */
  readonly initialEmptyRowCaret?: RichEmptyRowCaret | undefined;
  readonly initialTableCaret?: RichTableCaret | undefined;
  /** Mutable ref that receives the mounted TipTap Editor so parents can drive formatting. */
  readonly editorRef?: MutableRefObject<RichEditorInstance | null>;
  /** Called whenever a local draft changes (debounced commit is handled upstream). */
  readonly onDraft?: (blockId: string, document: RichDocument, text: string) => void;
  /** Capture preceding pending typing before an accepted table-content intention. */
  readonly onTableBoundary?: () => void;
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
export function RichBlockEditor({ blockId, document, acknowledgedDocument, placeholder, focused, initialSectionDisclosure, onSectionToggle, caret, initialEmptyRowCaret, initialTableCaret, editorRef, onDraft, onTableBoundary, onCommit,tableViewAdapter,onReady }: RichBlockEditorProps): ReactNode {
  const [pasteError,setPasteError]=useState('');
  // The options object is built once per mount and handed to useEditor unchanged forever after.
  // TipTap's useEditor compares the options it was last given against the live editor on EVERY parent
  // render, and on a mismatch calls Editor.setOptions — which ends in `view.updateState(this.state)`,
  // a full ProseMirror DOM resync under the person's fingers. This component re-renders whenever the
  // graph publishes (an autosave echo, the idle poll), so fresh closures per render used to force that
  // resync repeatedly behind an open editing pass; the callbacks are read through refs instead, and
  // the mount stays byte-identical between renders.
  const onDraftRef = useRef(onDraft);
  const onSectionToggleRef = useRef(onSectionToggle);
  const onTableBoundaryRef=useRef(onTableBoundary);
  const tableViewRef=useRef(tableViewAdapter);tableViewRef.current=tableViewAdapter;
  const emptyRowCaret = useRef(initialEmptyRowCaret);
  const tableCaret=useRef(initialTableCaret);
  const editorRefSlot = useRef(editorRef);
  const acknowledgedRef=useRef(acknowledgedDocument??document);
  acknowledgedRef.current=acknowledgedDocument??document;
  useEffect(() => { onDraftRef.current = onDraft; onSectionToggleRef.current = onSectionToggle; onTableBoundaryRef.current=onTableBoundary; editorRefSlot.current = editorRef; });
  const [editorOptions] = useState<UseEditorOptions>(() => ({
    extensions: richBlockExtensions(placeholder,setPasteError,initialSectionDisclosure,() => onSectionToggleRef.current?.(),tableViewAdapter?{read:index=>tableViewRef.current?.read(index),viewport:index=>tableViewRef.current?.viewport?.(index),onKeepVisible:(index,value)=>tableViewRef.current?.onKeepVisible?.(index,value),onMap:(index,rows,columns,table)=>tableViewRef.current?.onMap?.(index,rows,columns,table),onRootMap:map=>tableViewRef.current?.onRootMap?.(map),onError:setPasteError}:undefined),
    content: document ? (richEditorMountDocument(sectionDocumentForEditor(canonicalDocumentToEditor(JSON.parse(richDocumentToString(document))))) as never) : { type: "doc", content: [{ type: "paragraph", content: [] }] },
    editorProps: {
      attributes: {
        class: "rich-block",
        "aria-label": "Rich текст блока",
        "data-block": blockId,
      },
    },
    onUpdate: ({ editor,transaction }) => {
      if (editorRefSlot.current) editorRefSlot.current.current = editor;
      const publish=()=>onDraftRef.current?.(blockId,richEditorDraftDocument(editor.state.doc),editor.getText());
      // Pending data and the existing save/session paths update synchronously;
      // only React's surrounding presentation work is nonurgent for a local sort.
      if(transaction.getMeta(richTableSortMeta)===true)startTransition(publish);else publish();
    },
  }));
  const editor = useEditor(editorOptions);
  const ready=useRef(false);useEffect(()=>{if(editor&&!ready.current){ready.current=true;onReady?.(editor);}},[editor,onReady]);
  useEffect(()=>{if(!editor||!tableViewAdapter?.subscribe)return;let queued=false,alive=true;const refresh=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;if(alive&&!editor.isDestroyed){const tr=editor.state.tr.setMeta('richTableViewRefresh',true).setMeta('addToHistory',false);if(editor.view.hasFocus()&&!editor.view.composing&&richTableAtSelection(editor.state))tr.scrollIntoView();editor.view.dispatch(tr);}});};refresh();const unsubscribe=tableViewAdapter.subscribe(refresh);return()=>{alive=false;unsubscribe();};},[editor,tableViewAdapter]);
  useEffect(()=>{if(!editor)return;const checkpoint=({transaction,nextState}:EditorEvents['beforeTransaction'])=>{if(transaction.docChanged&&transaction.getMeta(tableEditMeta)===true&&!nextState.doc.eq(editor.state.doc))onTableBoundaryRef.current?.();};editor.on('beforeTransaction',checkpoint);return()=>{editor.off('beforeTransaction',checkpoint);};},[editor]);

  useEffect(()=>{if(!editor)return;const undo=(event:Event)=>{if(undoImmediateArticlePaste(editor)){event.preventDefault();return;}if(!sectionAtSelection(editor.state)&&!sectionEditHistoryKey.getState(editor.state)&&!richTableAtSelection(editor.state)&&!tableHistoryKey.getState(editor.state))return;try{const live=parseRichDocument(editorDocumentToCanonical(sectionDocumentFromEditor(editor.getJSON())));if(acknowledgedRef.current&&stableJson(live)!==stableJson(acknowledgedRef.current)&&editor.commands.undo())event.preventDefault();}catch{/* Unsupported content remains recoverable through the established shared path. */}};const click=(event:MouseEvent)=>{const link=event.target instanceof Element?event.target.closest('a'):null;if(link&&(event.ctrlKey||event.metaKey)&&isSafeRichHref(link.getAttribute('href'))){event.preventDefault();window.open(link.getAttribute('href')!,'_blank','noopener,noreferrer');}};editor.view.dom.addEventListener('tessera:undo-paste',undo);editor.view.dom.addEventListener('click',click);return()=>{editor.view.dom.removeEventListener('tessera:undo-paste',undo);editor.view.dom.removeEventListener('click',click);};},[editor]);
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
      instance.view.dom.dispatchEvent(new Event('tessera:table-finish-resize'));
      const canonical=richEditorDraftDocument(instance.state.doc);
      if (onDraft) onDraft(blockId, canonical, instance.getText());
      onCommit?.({ document: canonical, text: instance.getText() });
    };
    instance.view.dom.addEventListener("keydown", keydown);
    return () => instance.view.dom.removeEventListener("keydown", keydown);
  }, [editor, blockId, onDraft, onCommit]);

  useEffect(() => {
    if (editorRef && editor) editorRef.current = editor;
  }, [editor, editorRef]);

  useEffect(() => {
    if (!focused || !editor) return;
    const target = emptyRowCaret.current;
    emptyRowCaret.current = undefined;
    const emptyPosition = target && emptyRowCaretToPosition(editor.state.doc, target);
    const tableTarget=tableCaret.current;tableCaret.current=undefined;
    const tablePosition=tableTarget&&tableCaretToPosition(editor.state.doc,tableTarget);
    editor.commands.focus(tablePosition ?? emptyPosition ?? (caret === undefined ? null : textOffsetToPosition(editor.state.doc, caret)));
  }, [focused, caret, editor]);

  return <><EditorContent editor={editor} />{pasteError&&<div className="article-paste-error" role="alert">{pasteError}</div>}</>;
}
