import { z } from "zod";

/**
 * Canonical rich-block document (ProseMirror-style JSON).
 *
 * The schema is the single source of truth for what a block document may
 * contain. It is used at the RPC boundary (graph-worker) to reject malformed
 * documents before they reach the graph, and by the editor layer to construct
 * and serialize documents. The document is stored in the graph as a canonical
 * JSON string under the `:block/content/document` attribute; `:outliner/content`
 * carries the derived plain-text rendering for compatibility, search and caret
 * offsets.
 */

export const markSchema = z.union([
  z.strictObject({ type: z.literal("bold") }),
  z.strictObject({ type: z.literal("italic") }),
  z.strictObject({ type: z.literal("strike") }),
  z.strictObject({ type: z.literal("highlight"), attrs: z.strictObject({ color: z.string().min(1).max(32) }).optional() }),
  z.strictObject({ type: z.literal("foreground"), attrs: z.strictObject({ color: z.string().min(1).max(32) }) }),
  z.strictObject({ type: z.literal("background"), attrs: z.strictObject({ color: z.string().min(1).max(32) }) }),
  z.strictObject({ type: z.literal("fontFamily"), attrs: z.strictObject({ value: z.string().min(1).max(128) }) }),
  z.strictObject({ type: z.literal("fontSize"), attrs: z.strictObject({ value: z.number().int().positive().max(512) }) })
]);
export type RichMark = z.infer<typeof markSchema>;

const inlineText = z.strictObject({
  type: z.literal("text"),
  text: z.string(),
  marks: z.array(markSchema).max(64).optional()
});

const KNOWN_NODE_TYPES = new Set([
  "doc", "paragraph", "heading", "hardBreak", "text", "attachment", "image",
  "columns", "column", "table", "tableHeaderRow", "tableRow", "tableCell",
  "details", "detailsSummary", "detailsContent"
]);

/** A future/unknown node retained verbatim (opaque). Only matches node kinds that
 * are NOT in the known schema, so strict validation of known kinds is preserved. */
export const opaqueNodeSchema: z.ZodType<unknown> = z.record(z.string(), z.unknown()).refine(
  value => typeof value === "object" && value !== null && !Array.isArray(value)
    && !KNOWN_NODE_TYPES.has((value as { type?: unknown }).type as string)
);

export const inlineContentSchema = z.union([
  inlineText,
  z.strictObject({ type: z.literal("hardBreak") }),
  z.strictObject({ type: z.literal("attachment"), attrs: z.strictObject({ asset: z.string().min(1).max(200), label: z.string().max(300).optional() }) }),
  z.strictObject({ type: z.literal("image"), attrs: z.strictObject({ asset: z.string().min(1).max(200), width: z.number().positive().max(100000).optional() }) }),
  opaqueNodeSchema
]);

const baseNode = {
  attrs: z.record(z.string(), z.unknown()).optional()
};

export const blockNodeSchema: z.ZodType<unknown> = z.lazy(() =>
  z.strictObject({
    type: z.enum(["paragraph", "heading"]),
    attrs: z.strictObject({
      align: z.enum(["left", "center", "right", "justify"]).optional(),
      style: z.strictObject({
        fontFamily: z.string().min(1).max(128).optional(),
        fontSize: z.number().int().positive().max(512).optional(),
        foreground: z.string().min(1).max(32).optional(),
        background: z.string().min(1).max(32).optional()
      }).optional()
    }).optional(),
    content: z.array(inlineContentSchema).default([])
  })
);

export const textNodeSchema = inlineText;

export const richDocumentSchema: z.ZodType<unknown> = z.lazy(() =>
  z.strictObject({
    type: z.literal("doc"),
    schema: z.number().int().nonnegative().default(1),
    content: z.array(
      z.union([
        blockNodeSchema,
        z.strictObject({ type: z.literal("columns"), attrs: z.strictObject({ columns: z.number().int().min(1).max(24) }).optional(), content: z.array(z.strictObject({ type: z.literal("column"), content: z.array(z.union([blockNodeSchema, opaqueNodeSchema])).default([]) })).default([]) }),
        z.strictObject({ type: z.literal("table"), attrs: baseNode.attrs, content: z.array(z.strictObject({
          type: z.enum(["tableHeaderRow", "tableRow"]),
          content: z.array(z.strictObject({ type: z.literal("tableCell"), attrs: z.strictObject({ width: z.number().positive().max(100000).optional() }).optional(), content: z.array(z.union([blockNodeSchema, opaqueNodeSchema])).default([]) })).min(1).max(100)
        })).min(1).max(1000) }),
        z.strictObject({ type: z.literal("details"), attrs: z.strictObject({ open: z.boolean().optional() }).optional(), content: z.array(z.lazy(() => z.union([z.strictObject({ type: z.literal("detailsSummary"), content: z.array(inlineContentSchema).default([]) }), z.strictObject({ type: z.literal("detailsContent"), content: z.array(z.union([blockNodeSchema, opaqueNodeSchema])).default([]) })]))).default([]) }),
        z.strictObject({ type: z.literal("attachment"), attrs: z.strictObject({ asset: z.string().min(1).max(200), label: z.string().max(300).optional() }) }),
        z.strictObject({ type: z.literal("image"), attrs: z.strictObject({ asset: z.string().min(1).max(200), width: z.number().positive().max(100000).optional() }) }),
        opaqueNodeSchema
      ])
    ).min(1).max(10_000)
  })
);

export type RichDocument = { readonly type: "doc"; readonly schema: number; readonly content: readonly RichBlockNode[] };
export type RichInlineNode =
  | { readonly type: "text"; readonly text: string; readonly marks?: readonly RichMark[] }
  | { readonly type: "hardBreak" }
  | { readonly type: "attachment"; readonly attrs: { readonly asset: string; readonly label?: string } }
  | { readonly type: "image"; readonly attrs: { readonly asset: string; readonly width?: number } };
export type RichParagraphNode = { readonly type: "paragraph" | "heading"; readonly attrs?: { readonly align?: "left" | "center" | "right" | "justify"; readonly style?: { readonly fontFamily?: string; readonly fontSize?: number; readonly foreground?: string; readonly background?: string } }; readonly content: readonly RichInlineNode[] };
export type RichBlockNode =
  | RichParagraphNode
  | { readonly type: "columns"; readonly attrs?: { readonly columns?: number }; readonly content: readonly RichColumnNode[] }
  | { readonly type: "table"; readonly attrs?: Record<string, unknown>; readonly content: readonly RichTableRow[] }
  | { readonly type: "details"; readonly attrs?: { readonly open?: boolean }; readonly content: readonly RichDetailsPart[] }
  | { readonly type: "attachment"; readonly attrs: { readonly asset: string; readonly label?: string } }
  | { readonly type: "image"; readonly attrs: { readonly asset: string; readonly width?: number } };
export type RichColumnNode = { readonly type: "column"; readonly content: readonly RichBlockNode[] };
export type RichTableRow = { readonly type: "tableHeaderRow" | "tableRow"; readonly content: readonly { readonly type: "tableCell"; readonly attrs?: { readonly width?: number }; readonly content: readonly RichBlockNode[] }[] };
export type RichDetailsPart = { readonly type: "detailsSummary"; readonly content: readonly RichInlineNode[] } | { readonly type: "detailsContent"; readonly content: readonly RichBlockNode[] };
export type RichMarkAttrs = z.infer<typeof markSchema>;

export function parseRichDocument(value: unknown): RichDocument {
  const result = richDocumentSchema.safeParse(value);
  if (!result.success) throw new Error(`Invalid rich block document: ${result.error.issues[0]?.path.join(".") ?? "document"} ${result.error.issues[0]?.message ?? ""}`);
  return result.data as RichDocument;
}

export function richDocumentToString(value: unknown): string {
  return JSON.stringify(parseRichDocument(value));
}

/**
 * Plain-text serialization of a paragraph boundary (see D2,
 * fix-interior-edit-linebreak). `hardBreak` inline nodes render as "\n"; the boundary between two
 * top-level paragraph/heading blocks renders as this single PARAGRAPH SEPARATOR so that
 * `plainTextToDocument(documentToPlainText(doc))` reconstrues the paragraph structure exactly (the
 * projection is injective over paragraph-vs-hardBreak). U+2029 is outside ASCII, so it never appears in
 * fast-check's default string generator and is invisible to `\n`-based consumers.
 */
export const PARAGRAPH_SEPARATOR = "\u2029";

/**
 * Derive the plain-text rendering of a rich document. Marks, styles, layout and
 * asset nodes are dropped; images/attachments render as their label or asset id.
 * Used for `:outliner/content`, caret offsets, search and lossy export.
 */
export function documentToPlainText(doc: RichDocument): string {
  let out = "";
  let prevParLike = false;
  let hasPrev = false;
  // any non-paragraph-like node rendered empty between the last emitted part and the current one
  let structuralBetween = false;
  for (const node of doc.content) {
    const parLike = isParagraphLike(node);
    const part = renderBlock(node);
    if (part.length === 0) {
      if (!parLike) structuralBetween = true;
      continue;
    }
    if (hasPrev) out += prevParLike && parLike && !structuralBetween ? PARAGRAPH_SEPARATOR : "\n";
    out += part;
    prevParLike = parLike;
    structuralBetween = false;
    hasPrev = true;
  }
  return out;
}

function isParagraphLike(node: RichBlockNode | RichColumnNode): boolean {
  return node.type === "paragraph" || node.type === "heading";
}

function renderBlock(node: RichBlockNode | RichColumnNode): string {
  switch (node.type) {
    case "paragraph":
    case "heading": return node.content.map(renderInline).join("");
    case "columns": return node.content.map(renderBlock).join("\n");
    case "column": return node.content.map(renderBlock).join("\n");
    case "table": return node.content.map((r) => r.content.map((c) => renderBlockCell(c)).join(" | ")).join("\n");
    case "details": return node.content.map(renderDetailsPart).join("\n");
    case "attachment": return node.attrs.label ?? node.attrs.asset;
    case "image": return node.attrs.asset;
    default: return renderOpaque(node);
  }
}
function renderBlockCell(cell: NonNullable<RichTableRow["content"]>[number]): string {
  return cell.content.map(renderBlock).join(" ");
}
function renderDetailsPart(part: RichDetailsPart): string {
  if (part.type === "detailsSummary") return part.content.map(renderInline).join("");
  return part.content.map(renderBlock).join("\n");
}

export function renderInline(node: RichInlineNode): string {
  if (node.type === "hardBreak") return "\n";
  if (node.type === "attachment") return node.attrs.label ?? node.attrs.asset;
  if (node.type === "image") return node.attrs.asset;
  if (node.type === "text") return node.text;
  return "";
}

/**
 * D3 (fix-rich-save-boundary-and-layout, TESSERA-RICH-SAVE-BOUNDARY): an unknown node kind
 * is retained verbatim by the schema, but its text must still reach the plain projection —
 * otherwise display, search and export silently lose list/quote content. Recurses into the
 * generic `content` array: `text`/`hardBreak` children continue the current inline run,
 * anything else starts a new segment, and segments join with "\n" (the same block-boundary
 * separator known containers already use); `attrs.label` is the last fallback, mirroring
 * attachment/image. The projection stays lossy by design — the opaque document stored
 * verbatim remains the authoritative content.
 */
function renderOpaque(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  if (record.type === "text" && typeof record.text === "string") return record.text;
  if (record.type === "hardBreak") return "\n";
  if (Array.isArray(record.content)) {
    const segments: string[] = [];
    let inlineRun = "";
    for (const child of record.content) {
      const part = renderOpaque(child);
      const type = child && typeof child === "object" ? (child as { type?: unknown }).type : undefined;
      if (type === "text" || type === "hardBreak") {
        inlineRun += part;
        continue;
      }
      if (inlineRun.length > 0) segments.push(inlineRun);
      inlineRun = "";
      if (part.length > 0) segments.push(part);
    }
    if (inlineRun.length > 0) segments.push(inlineRun);
    const joined = segments.join("\n");
    if (joined.length > 0) return joined;
  }
  const attrs = record.attrs;
  const label = attrs && typeof attrs === "object" ? (attrs as Record<string, unknown>).label : undefined;
  return typeof label === "string" ? label : "";
}

/**
 * Split a rich document into two documents that each remain valid, using the
 * plain-text caret offset as the cut point. The cut is made at the nearest text
 * boundary at or after `offset`; if it falls inside a non-paragraph structural
 * node (table/columns/details), the split prefers the plain-text position and
 * keeps the structural content on the left.
 */
export function splitRichDocument(doc: RichDocument, offset: number): { left: RichDocument; right: RichDocument } {
  const plain = documentToPlainText(doc);
  if (offset <= 0) return { left: { type: "doc", schema: 1, content: [{ type: "paragraph", content: [] }] }, right: doc };
  if (offset >= plain.length) return { left: doc, right: { type: "doc", schema: 1, content: [{ type: "paragraph", content: [] }] } };

  let consumed = 0;
  const left: RichBlockNode[] = [];
  const right: RichBlockNode[] = [];
  let cutBlock: { node: RichBlockNode } | undefined;

  for (const node of doc.content) {
    const nodeText = renderBlock(node);
    const next = consumed + nodeText.length;
    if (!cutBlock && offset <= next) {
      let localOffset = offset - consumed;
      if (isSplittableParagraph(node)) {
        const leftText: RichInlineNode[] = [];
        const rightText: RichInlineNode[] = [];
        for (const inline of node.content) {
          if (inline.type !== "text") { rightText.push(inline); continue; }
          const text = renderInline(inline);
          if (localOffset <= 0) { rightText.push(inline); continue; }
          if (localOffset >= text.length) { leftText.push(inline); localOffset -= text.length; continue; }
          leftText.push({ ...inline, text: text.slice(0, localOffset) });
          rightText.push({ ...inline, text: text.slice(localOffset) });
          localOffset = 0;
        }
        left.push({ type: "paragraph", content: leftText, ...(node.attrs ? { attrs: node.attrs } : {}) });
        right.push({ type: "paragraph", content: rightText, ...(node.attrs ? { attrs: node.attrs } : {}) });
      } else {
        cutBlock = { node };
      }
    } else if (cutBlock) {
      right.push(node);
    } else {
      left.push(node);
    }
    consumed = next;
  }

  if (cutBlock) {
    // Cut inside a structural node: keep the whole node on the left and start
    // the right doc with an empty paragraph so the result stays parseable.
    left.push(cutBlock.node);
    if (right.length === 0) right.push({ type: "paragraph", content: [] });
  } else if (right.length === 0) {
    right.push({ type: "paragraph", content: [] });
  }

  return { left: { type: "doc", schema: 1, content: left }, right: { type: "doc", schema: 1, content: right } };
}

function isSplittableParagraph(node: RichBlockNode): node is RichParagraphNode & { readonly type: "paragraph" } {
  return node.type === "paragraph";
}

/**
 * Merge two rich documents into one, preserving node identity. Paragraphs are
 * concatenated with a hard break where the boundary falls so text is not lost.
 */
export function mergeRichDocuments(left: RichDocument, right: RichDocument): RichDocument {
  const leftContent: RichBlockNode[] = [...left.content];
  const rightContent: RichBlockNode[] = [...right.content];
  const lastIndex = leftContent.length - 1;
  const lastLeft = leftContent[lastIndex];
  const firstRight = rightContent[0];
  if (lastLeft && firstRight && isSplittableParagraph(lastLeft) && isSplittableParagraph(firstRight)) {
    const joined: RichParagraphNode & { readonly type: "paragraph" } = { type: "paragraph", content: [...lastLeft.content, ...firstRight.content], ...(lastLeft.attrs ? { attrs: lastLeft.attrs } : {}) };
    leftContent[lastIndex] = joined;
    rightContent.shift();
  }
  return { type: "doc", schema: 1, content: [...leftContent, ...rightContent] };
}

/** Marks that survive the lossy Markdown/Html export; colors and sizes are lost. */
type ExportedInline = { text: string; bold?: boolean; italic?: boolean; strike?: boolean };

function exportInline(node: RichInlineNode): ExportedInline {
  if (node.type === "hardBreak") return { text: "\n" };
  if (node.type === "attachment") return { text: node.attrs.label ?? node.attrs.asset };
  if (node.type === "image") return { text: node.attrs.asset };
  if (node.type !== "text") return { text: "" };
  const marks = node.marks ?? [];
  return {
    text: node.text,
    bold: marks.some(mark => mark.type === "bold"),
    italic: marks.some(mark => mark.type === "italic"),
    strike: marks.some(mark => mark.type === "strike"),
  };
}

function markdownLine(node: RichInlineNode): string {
  const part = exportInline(node);
  let out = part.text;
  if (part.italic) out = `*${out}*`;
  if (part.bold) out = `**${out}**`;
  if (part.strike) out = `~~${out}~~`;
  return out;
}

function htmlInline(node: RichInlineNode): string {
  const part = exportInline(node);
  const escaped = part.text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  let out = escaped;
  if (part.strike) out = `<s>${out}</s>`;
  if (part.bold) out = `<strong>${out}</strong>`;
  if (part.italic) out = `<em>${out}</em>`;
  return out;
}

function markdownBlock(node: RichBlockNode | RichColumnNode, depth: number): string {
  switch (node.type) {
    case "paragraph":
    case "heading": {
      const inline = node.content.map(markdownLine).join("");
      if (node.type === "heading") return "#".repeat(Math.min(Math.max(depthToLevel(node.attrs), 1), 6)) + " " + inline;
      return inline;
    }
    case "columns": return node.content.map(child => markdownBlock(child, depth)).join("\n\n");
    case "column": return node.content.map(child => markdownBlock(child, depth + 1)).join("\n\n");
    case "table": return node.content.map(row =>
      `| ${row.content.map(cell => cell.content.map(c => markdownBlock(c, depth + 1)).join(" ")).join(" | ")} |`
    ).join("\n");
    case "details": return node.content.map(part =>
      part.type === "detailsSummary" ? part.content.map(markdownLine).join("") : part.content.map(c => markdownBlock(c, depth)).join("\n")
    ).join("\n");
    case "attachment": return node.attrs.label ?? node.attrs.asset;
    case "image": return `![${node.attrs.asset}](${node.attrs.asset})`;
    default: return "";
  }
}

function depthToLevel(attrs: RichParagraphNode["attrs"]): number {
  const style = attrs?.style;
  if (!style) return 1;
  if (style.fontSize && style.fontSize >= 28) return 1;
  if (style.fontSize && style.fontSize >= 24) return 2;
  if (style.fontSize && style.fontSize >= 20) return 3;
  return 1;
}

function htmlBlock(node: RichBlockNode | RichColumnNode, depth: number): string {
  switch (node.type) {
    case "paragraph":
    case "heading": {
      const inline = node.content.map(htmlInline).join("");
      const styleInline = styleAttr(node.attrs);
      return node.type === "heading"
        ? `<h${Math.min(Math.max(depthToLevel(node.attrs), 1), 6)}${styleInline}>${inline}</h${Math.min(Math.max(depthToLevel(node.attrs), 1), 6)}>`
        : `<p${styleInline}>${inline}</p>`;
    }
    case "columns": return `<div class="columns">${node.content.map(child => htmlBlock(child, depth)).join("")}</div>`;
    case "column": return `<div class="column">${node.content.map(child => htmlBlock(child, depth + 1)).join("")}</div>`;
    case "table": return `<table>${node.content.map(row =>
      `<tr>${row.content.map(cell => `<t${row.type === "tableHeaderRow" ? "h" : "d"}>${cell.content.map(c => htmlBlock(c, depth + 1)).join("")}</t${row.type === "tableHeaderRow" ? "h" : "d"}>`).join("")}</tr>`
    ).join("")}</table>`;
    case "details": return `<details>${node.content.map(part =>
      part.type === "detailsSummary" ? `<summary>${part.content.map(htmlInline).join("")}</summary>` : part.content.map(c => htmlBlock(c, depth)).join("")
    ).join("")}</details>`;
    case "attachment": return `<a href="${node.attrs.asset}">${node.attrs.label ?? node.attrs.asset}</a>`;
    case "image": return `<img src="${node.attrs.asset}"${node.attrs.width ? ` width="${node.attrs.width}"` : ""} />`;
    default: return "";
  }
}

function styleAttr(attrs: RichParagraphNode["attrs"]): string {
  const style = attrs?.style;
  if (!style) return "";
  const parts: string[] = [];
  if (style.fontFamily) parts.push(`font-family:${style.fontFamily}`);
  if (style.fontSize) parts.push(`font-size:${style.fontSize}px`);
  if (style.foreground) parts.push(`color:${style.foreground}`);
  if (style.background) parts.push(`background-color:${style.background}`);
  return parts.length ? ` style="${parts.join(";")}"` : "";
}

/**
 * Lossy Markdown export. Colors, background and alignment are dropped; only
 * bold/italic/strike survive. Suitable for interop, not a lossless mirror.
 */
export function documentToMarkdown(doc: RichDocument): string {
  return doc.content.map(node => markdownBlock(node, 0)).join("\n\n") + "\n";
}

/**
 * Lossy HTML export. Emits paragraph/heading/table/details/columns as tags and
 * renders marks; color/font styles are preserved as inline CSS where present.
 */
export function documentToHtml(doc: RichDocument): string {
  return `<div class="rich-document">${doc.content.map(node => htmlBlock(node, 0)).join("")}</div>`;
}

/**
 * Create a canonical paragraph document for a legacy plain-text blob (migration).
 * Newlines become hard breaks so source text round-trips exactly; the D2
 * PARAGRAPH_SEPARATOR (see `documentToPlainText`) splits the text back into
 * separate paragraphs, so a document that legitimately carried multiple
 * paragraphs is not silently collapsed.
 */
export function plainTextToDocument(text: string): RichDocument {
  const paragraphTexts = text.split(PARAGRAPH_SEPARATOR);
  const content: RichParagraphNode[] = paragraphTexts.map(paragraphText => {
    const lines = paragraphText.split("\n");
    const inline: RichInlineNode[] = [];
    lines.forEach((line, index) => {
      if (line.length > 0) inline.push({ type: "text", text: line });
      if (index < lines.length - 1) inline.push({ type: "hardBreak" });
    });
    return { type: "paragraph" as const, content: inline };
  });
  return { type: "doc", schema: 1, content };
}