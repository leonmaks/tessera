import {createElement,type CSSProperties,type ReactNode} from 'react';
import {isSafeRichHref} from '@tessera-ts/domain';
import {richHeadingLevel} from '@tessera-ts/domain';
import type { RichBlockNode, RichDocument, RichInlineNode } from '@tessera-ts/domain';

// refine-zoom-and-journal-pages R1: the read-only block surface renders the canonical rich document
// with the same visual vocabulary the open editor uses. Every node becomes a React element — there
// is no HTML-string sink anywhere on this path, so markup carried inside block text can never
// materialize as an element (R3). Style-bearing values pass a positive allow-list before they reach
// a CSS property; anything the validator refuses is dropped silently (the text stays).
//
// The editor's StarterKit produces containers the canonical schema deliberately stores as opaque
// nodes (lists, quotes, code blocks, rules); they render here as their natural tags so a blurred
// list looks like the list being edited. Unknown opaque nodes fall back to the plain-preserving
// recursive walk mirroring the domain's renderOpaque semantics.

const SAFE_COLOR = /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)|hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/;
const SAFE_FONT_FAMILY = /^[A-Za-zА-Яа-яЁё0-9 _\-,'"“”«»()]{1,128}$/;

function safeColor(value: string | undefined): string | undefined {
  return value !== undefined && SAFE_COLOR.test(value) ? value : undefined;
}

function safeFontFamily(value: string | undefined): string | undefined {
  return value !== undefined && SAFE_FONT_FAMILY.test(value) ? value : undefined;
}

/** Heading depth is encoded as style.fontSize (≥28→H1, ≥24→H2, ≥20→H3) — the domain contract. */
function headingLevel(attrs: { readonly style?: { readonly fontSize?: number } } | undefined): number { return richHeadingLevel(attrs?.style?.fontSize); }

type Mark = { readonly type: string; readonly attrs?: Record<string, unknown> };

/** Fold marks around a run, innermost first, exactly like the editor nests its marks. */
function wrapMarks(text: ReactNode, marks: readonly Mark[] | undefined, keyPrefix: string): ReactNode {
  let node: ReactNode = text;
  (marks ?? []).forEach((mark, index) => {
    const key = `${keyPrefix}-m${index}`;
    const color = safeColor(mark.attrs?.['color'] as string | undefined);
    switch (mark.type) {
      case 'bold': node = <strong key={key}>{node}</strong>; break;
      case 'italic': node = <em key={key}>{node}</em>; break;
      case 'strike': node = <s key={key}>{node}</s>; break;
      case 'code': node = <code key={key}>{node}</code>; break;
      case 'link': if(isSafeRichHref(mark.attrs?.href)) node=<a key={key} href={mark.attrs.href} title={typeof mark.attrs.title==='string'?mark.attrs.title:undefined} target="_blank" rel="noopener noreferrer" onMouseDown={e=>e.stopPropagation()} onFocus={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>{node}</a>; break;
      case 'highlight': node = <mark key={key} style={color !== undefined ? { backgroundColor: color } : undefined}>{node}</mark>; break;
      case 'foreground': node = <span key={key} style={color !== undefined ? { color } : undefined}>{node}</span>; break;
      case 'background': node = <span key={key} style={color !== undefined ? { backgroundColor: color } : undefined}>{node}</span>; break;
      case 'fontFamily': {
        const family = safeFontFamily(mark.attrs?.['value'] as string | undefined);
        node = <span key={key} style={family !== undefined ? ({ fontFamily: family } as CSSProperties) : undefined}>{node}</span>;
        break;
      }
      case 'fontSize': {
        const size = mark.attrs?.['value'];
        node = typeof size === 'number' && Number.isInteger(size) && size > 0 && size <= 512
          ? <span key={key} style={{ fontSize: `${size}px` }}>{node}</span>
          : node;
        break;
      }
      default: break;
    }
  });
  return node;
}

function blockStyle(attrs: RichBlockNode['attrs']): CSSProperties | undefined {
  if (!attrs) return undefined;
  // Домен типизирует attrs абзаца объединением с широкими вариантами; проекция читает их через
  // сужённое представление, а каждое значение всё равно проходит положительный allow-list ниже.
  const source = attrs as { readonly align?: unknown; readonly style?: unknown };
  const styleAttrs = typeof source.style === 'object' && source.style !== null
    ? source.style as { readonly foreground?: string; readonly background?: string; readonly fontFamily?: string; readonly fontSize?: number }
    : undefined;
  const style: Record<string, string> = {};
  if (typeof source.align === 'string') style['textAlign'] = source.align;
  if (styleAttrs) {
    const color = safeColor(styleAttrs.foreground);
    const background = safeColor(styleAttrs.background);
    const family = safeFontFamily(styleAttrs.fontFamily);
    if (color !== undefined) style['color'] = color;
    if (background !== undefined) style['backgroundColor'] = background;
    if (family !== undefined) style['fontFamily'] = family;
    if (styleAttrs.fontSize !== undefined && Number.isInteger(styleAttrs.fontSize)) style['fontSize'] = `${styleAttrs.fontSize}px`;
  }
  return Object.keys(style).length > 0 ? style as CSSProperties : undefined;
}

function renderInline(node: RichInlineNode, key: string): ReactNode {
  if (node.type === 'hardBreak') return <br key={key} />;
  if (node.type === 'text') {
    // Без marks текст остаётся голой строкой — ровно как ProseMirror кладёт его в DOM.
    if (!node.marks || node.marks.length === 0) return node.text;
    return wrapMarks(node.text, node.marks as readonly Mark[] | undefined, key);
  }
  if (node.type === 'attachment' || node.type === 'image') {
    const label = 'label' in node.attrs ? node.attrs.label : undefined;
    return <span key={key} className="rich-ref">{label ?? node.attrs.asset}</span>;
  }
  // Unknown inline payload: its plain projection only — never a guessed element.
  return <span key={key}>{opaqueText(node)}</span>;
}

function renderInlines(content: readonly RichInlineNode[] | undefined, keyPrefix: string): ReactNode[] {
  // Opaque editor-native containers can contain empty paragraphs without content.
  // Render them empty without normalizing or modifying the stored opaque payload.
  return (content ?? []).map((node, index) => renderInline(node, `${keyPrefix}-${index}`));
}

/** Plain-text walk over an opaque node, mirroring domain renderOpaque (segments join on \n). */
function opaqueText(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const record = value as Record<string, unknown>;
  if (record['type'] === 'text' && typeof record['text'] === 'string') return record['text'];
  if (record['type'] === 'hardBreak') return '\n';
  if (Array.isArray(record['content'])) {
    return record['content'].map(child => opaqueText(child)).join('\n');
  }
  const attrs = record['attrs'];
  const label = attrs && typeof attrs === 'object' ? (attrs as Record<string, unknown>)['label'] : undefined;
  return typeof label === 'string' ? label : '';
}

function renderBlocks(content: readonly RichBlockNode[], keyPrefix: string): ReactNode[] {
  return content.map((node, index) => renderBlock(node, `${keyPrefix}-${index}`));
}

function renderBlock(node: RichBlockNode, key: string): ReactNode {
  if (node.type === 'paragraph') return <p key={key} style={blockStyle(node.attrs)}>{renderInlines(node.content, key)}</p>;
  if (node.type === 'heading') {
    const level = headingLevel(node.attrs);
    const content = renderInlines(node.content, key);
    return createElement(`h${level}`,{key},content);
  }
  if (node.type === 'columns') {
    return <div key={key} className="columns">{node.content.map((column, index) => <div key={`${key}-${index}`} className="column">{renderBlocks(column.content, `${key}-${index}`)}</div>)}</div>;
  }
  if (node.type === 'table') {
    return (
      <div className="tableWrapper" key={key}><table>
        <tbody>
          {node.content.map((row, rowIndex) => (
            <tr key={`${key}-${rowIndex}`}>
              {row.content.map((cell, cellIndex) => createElement(row.type==='tableHeaderRow'||cell.attrs?.header?'th':'td',{key:`${key}-${rowIndex}-${cellIndex}`,colSpan:cell.attrs?.colspan,rowSpan:cell.attrs?.rowspan,style:cell.attrs?.width||cell.attrs?.colwidth?{width:cell.attrs?.width??cell.attrs?.colwidth?.reduce((a,b)=>a+b,0)}:undefined},renderBlocks(cell.content,`${key}-${rowIndex}-${cellIndex}`)))}
            </tr>
          ))}
        </tbody>
      </table></div>
    );
  }
  if (node.type === 'details') {
    const summary = node.content.find(part => part.type === 'detailsSummary');
    const rest = node.content.filter(part => part.type === 'detailsContent');
    return (
      <details key={key} open={node.attrs?.open===true} data-rich-section-read onMouseDown={event=>{if(event.target instanceof Element&&event.target.closest('summary'))event.stopPropagation();}} onFocus={event=>{if(event.target instanceof Element&&event.target.closest('summary'))event.stopPropagation();}} onClick={event=>{if(event.target instanceof Element&&event.target.closest('summary'))event.stopPropagation();}}>
        {summary !== undefined && <summary aria-label="Раскрывающаяся секция">{summary.attrs?.level?createElement(`h${summary.attrs.level}`,{},renderInlines(summary.content, `${key}-s`)):renderInlines(summary.content, `${key}-s`)}</summary>}
        {rest.map((part, index) => <div key={`${key}-c${index}`}>{renderBlocks(part.content, `${key}-c${index}`)}</div>)}
      </details>
    );
  }
  if (node.type === 'attachment' || node.type === 'image') {
    const label = 'label' in node.attrs ? node.attrs.label : undefined;
    return <span key={key} className="rich-ref">{label ?? node.attrs.asset}</span>;
  }
  // Schema-opaque territory: the editor-native containers render naturally, everything else
  // degrades to paragraphs of its plain projection.
  const type = node.type as string;
  if (type === 'bulletList' || type === 'orderedList') {
    const items = Array.isArray((node as unknown as { content?: unknown[] }).content) ? (node as unknown as { content: RichBlockNode[] }).content : [];
    const rendered = items.map((item, index) => renderBlock(item, `${key}-${index}`));
    const start=(node as unknown as {attrs?:{start?:number}}).attrs?.start;
    return type === 'bulletList' ? <ul key={key}>{rendered}</ul> : <ol key={key} start={start}>{rendered}</ol>;
  }
  if (type === 'listItem') {
    const items = Array.isArray((node as unknown as { content?: unknown[] }).content) ? (node as unknown as { content: RichBlockNode[] }).content : [];
    return <li key={key}>{renderBlocks(items, key)}</li>;
  }
  if (type === 'blockquote') {
    const items = Array.isArray((node as unknown as { content?: unknown[] }).content) ? (node as unknown as { content: RichBlockNode[] }).content : [];
    return <blockquote key={key}>{renderBlocks(items, key)}</blockquote>;
  }
  if (type === 'codeBlock') {
    return <pre key={key}><code>{opaqueText(node)}</code></pre>;
  }
  if (type === 'horizontalRule') return <hr key={key} />;
  const text = opaqueText(node);
  return text.length > 0 ? <p key={key}>{text}</p> : null;
}

export function RichReadonlyView({ document }: { document: RichDocument }): ReactNode {
  return <>{renderBlocks(document.content, 'r')}</>;
}
