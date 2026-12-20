import { createElement, type KeyboardEvent } from "react";

export type EditorIntent =
  | { readonly kind: "split"; readonly block: string; readonly offset: number }
  | { readonly kind: "merge-previous"; readonly block: string }
  | { readonly kind: "indent"; readonly blocks: readonly string[] }
  | { readonly kind: "outdent"; readonly blocks: readonly string[] }
  | { readonly kind: "delete"; readonly block: string }
  | { readonly kind: "soft-break"; readonly block: string }
  | { readonly kind: "content.set"; readonly block: string; readonly document: unknown; readonly text: string };

export interface EditorKeyModifiers {
  readonly ctrl?: boolean;
  readonly shift?: boolean;
}
export interface EditorGateway { send(intent: EditorIntent): void | Promise<void>; reloadChildren?(parent: string): void | Promise<void>; }
export interface EditorState {
  readonly focus?: { readonly block: string; readonly offset: number };
  readonly selected: ReadonlySet<string>;
  readonly collapsed: ReadonlySet<string>;
  readonly documents: ReadonlyMap<string, unknown>;
}
export interface EditorController {
  focus(block: string, offset: number): void;
  select(block: string, additive?: boolean): void;
  collapse(block: string): void;
  expand(block: string): void;
  setDocument(block: string, document: unknown): void;
  key(key: "Enter" | "Backspace" | "Delete" | "Tab", modifiers?: EditorKeyModifiers): void;
  requestReload(parent: string, stale: boolean): void;
  snapshot(): EditorState;
}

export function createEditorController(gateway: EditorGateway): EditorController {
  let focus: EditorState["focus"];
  let selected = new Set<string>();
  let collapsed = new Set<string>();
  const documents = new Map<string, unknown>();
  return {
    focus(block, offset) { if (!Number.isInteger(offset) || offset < 0) throw new Error("Invalid caret offset"); focus = { block, offset }; selected = new Set([block]); },
    select(block, additive = false) { selected = additive ? new Set([...selected, block]) : new Set([block]); },
    collapse(block) { collapsed = new Set([...collapsed, block]); },
    expand(block) { collapsed = new Set([...collapsed].filter(value => value !== block)); },
    setDocument(block, document) { documents.set(block, document); },
    key(key, modifiers = {}) {
      const activeFocus = focus;
      if (!activeFocus) return;
      if (key === "Enter") {
        // Plain Enter adds a line inside the same block (local view state) and
        // never creates a new block. Shift+Enter inserts a soft break. Ctrl+Enter
        // confirms and exits: the pending rich document is committed through the
        // semantic `content.set` intent and focus leaves the block.
        if (modifiers.ctrl) {
          const document = documents.get(activeFocus.block);
          if (document === undefined) return;
          const text = renderDocumentText(document);
          void gateway.send({ kind: "content.set", block: activeFocus.block, document, text });
          documents.delete(activeFocus.block);
          focus = undefined;
        } else if (modifiers.shift) {
          void gateway.send({ kind: "soft-break", block: activeFocus.block });
        }
        return;
      }
      if (key === "Backspace") void gateway.send({ kind: "merge-previous", block: activeFocus.block });
      else if (key === "Delete") void gateway.send({ kind: "delete", block: activeFocus.block });
      else void gateway.send({ kind: modifiers.shift ? "outdent" : "indent", blocks: [...selected] });
    },
    requestReload(parent, stale) { if (stale) void gateway.reloadChildren?.(parent); },
    snapshot() { return Object.freeze({ ...(focus === undefined ? {} : { focus: Object.freeze({ ...focus }) }), selected: new Set(selected), collapsed: new Set(collapsed), documents: new Map(documents) }); }
  };
}

/** Minimal React boundary: it renders interaction controls but never imports graph storage. */
export function EditorBlock(props: { readonly block: string; readonly controller: EditorController; readonly children?: string }): ReturnType<typeof createElement> {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === "Backspace" || event.key === "Delete" || event.key === "Tab") { event.preventDefault(); props.controller.key(event.key, { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey }); }
  };
  return createElement("div", { role: "textbox", tabIndex: 0, "data-block": props.block, onFocus: () => props.controller.focus(props.block, 0), onKeyDown }, props.children ?? "");
}

/** Derive plain text from a pending rich document for the `content.set` intent. */
function renderDocumentText(document: unknown): string {
  if (!document || typeof document !== "object") return "";
  const doc = document as { content?: readonly unknown[] };
  if (!Array.isArray(doc.content)) return "";
  return doc.content.map(renderBlock).join("\n");
}
function renderBlock(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const block = node as { type?: string; content?: readonly unknown[]; text?: string; attrs?: Record<string, unknown> };
  if (block.type === "text") return block.text ?? "";
  if (block.type === "hardBreak") return "\n";
  if (Array.isArray(block.content)) return block.content.map(renderBlock).join("");
  return "";
}

export { RichBlockEditor, richBlockExtensions, textOffsetToPosition } from "./rich-block-editor.js";
export type { RichBlockEditorProps, RichBlockCommit, RichEditorInstance } from "./rich-block-editor.js";
export { editorDocumentToCanonical, canonicalDocumentToEditor, richHeadingLevel } from './rich-document-adapter.js';
export {insertRichSection,unwrapRichSection,sectionAtSelection,sectionInsertionReason,sectionDocumentFromEditor,editorSectionDisclosure} from './rich-section-extension.js';
export type { RichEmptyRowCaret } from './rich-section-extension.js';
export {rowStyleContext,setRowStyle,captureRowStyleIntent} from './rich-section-style.js';
export {rowTypographyContext,setRowTypography,captureRowTypographyIntent} from './rich-typography.js';
export {fontFamilies,rowFontPresentation,typographyHTMLAttributes} from './rich-typography-attributes.js';
export {insertRichTable,tableInsertionReason,changeRichTable,toggleRichTableHeader,richTableAtSelection,tableActionReason,tableHeaderModes,setRichTableColumnWidth,exitRichTable,tableEditMeta,tableHistoryKey} from './rich-table-extension.js';
export type {RichTableAction,RichTableContext} from './rich-table-extension.js';
export {RichTableControls} from './rich-table-controls.js';
export {EditorMenuGroup} from './editor-menu-popover.js';
export {EditorMenuIcon} from './editor-menu-icons.js';
export type {RichTableCaret} from './rich-table-selection.js';
export {sortRichTableCommand,cachedRichTableAt} from './rich-table-view-extension.js';
export type {RichTableViewOptions} from './rich-table-view-extension.js';

export {isCanonicalRichTableDocument} from './rich-table-selection.js';
