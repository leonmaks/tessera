import {createElement,createContext,useContext,useMemo,useSyncExternalStore,memo,type CSSProperties,type MouseEvent,type ReactNode} from 'react';
import type {RichTableViewPreferences} from './rich-table-view-preferences.js';
const noSubscribe=()=>()=>{},noSnapshot=()=>0;
import {applyRichTableView,type RichTable,type RichTableViewState} from '@tessera-ts/domain';
const TableViews=createContext<ReadonlyMap<number,RichTableViewState>|undefined>(undefined);
const TablePreferences=createContext<RichTableViewPreferences|undefined>(undefined);
function TablePresentation({table,index,children}:{table:RichTable;index:number;children:(view:ReturnType<typeof applyRichTableView>|undefined,settings:RichTableViewState|undefined,height:number|undefined,viewportActive:boolean)=>ReactNode}){
 const settings=useContext(TableViews)?.get(index),viewport=useContext(TablePreferences)?.viewport(index);
 // Store notifications also carry status changes. Rebuild cells only when their actual inputs change.
 return useMemo(()=>{let view:ReturnType<typeof applyRichTableView>|undefined;try{if(settings)view=applyRichTableView(table,settings);}catch{/* Preserve unsupported legacy tables. */}const canPin=viewport?.canPin!==false,effective=view&&settings?{...settings,pinTop:settings.pinTop&&canPin,pinLeft:settings.pinLeft&&canPin&&viewport?.canPinLeft!==false}:undefined,viewportActive=!!view&&!!settings&&canPin&&(settings.pinTop||settings.pinLeft);return children(view,effective,viewport?.height,viewportActive);},[table,settings,viewport,children]);
}
import {isSafeRichHref} from '@tessera-ts/domain';
import {richHeadingLevel,headingFontSizes} from '@tessera-ts/domain';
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
// Keep the read-only projection independent of the mounted editor package (including SSR).
function rowFontPresentation(attrs:Record<string,unknown>){
  const style=attrs.style&&typeof attrs.style==='object'?attrs.style as Record<string,unknown>:{},level=typeof attrs.level==='number'?attrs.level:0;
  const family=safeFontFamily(typeof style.fontFamily==='string'?style.fontFamily:undefined);
  const valid=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=512;
  const override=valid(style.fontSizeOverride)?style.fontSizeOverride:undefined;
  const size=override??(valid(style.fontSize)?style.fontSize:level>=1&&level<=6?headingFontSizes[level-1]:undefined);
  return{family,size,override:override!==undefined};
}

/** Heading depth is encoded as style.fontSize (≥28→H1, ≥24→H2, ≥20→H3) — the domain contract. */
function headingLevel(attrs: { readonly style?: { readonly fontSize?: number } } | undefined): number { return richHeadingLevel(attrs?.style?.fontSize); }

type Mark = { readonly type: string; readonly attrs?: Record<string, unknown> };

function isOrdinaryPrimaryClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

/** Fold marks around a run, innermost first, exactly like the editor nests its marks. */
function wrapMarks(text: ReactNode, marks: readonly Mark[] | undefined, keyPrefix: string, editableTitle: boolean): ReactNode {
  let node: ReactNode = text;
  const ordered=[...(marks??[]).filter(m=>m.type==='fontFamily'||m.type==='fontSize'),...(marks??[]).filter(m=>m.type!=='fontFamily'&&m.type!=='fontSize')];
  ordered.forEach((mark, index) => {
    const key = `${keyPrefix}-m${index}`;
    const color = safeColor(mark.attrs?.['color'] as string | undefined);
    switch (mark.type) {
      case 'bold': node = <strong key={key}>{node}</strong>; break;
      case 'italic': node = <em key={key}>{node}</em>; break;
      case 'strike': node = <s key={key}>{node}</s>; break;
      case 'code': node = <code key={key}>{node}</code>; break;
      case 'link':
        if (isSafeRichHref(mark.attrs?.href)) node = <a key={key} href={mark.attrs.href}
          title={typeof mark.attrs.title === 'string' ? mark.attrs.title : undefined}
          target="_blank" rel="noopener noreferrer" style={editableTitle ? { cursor: 'text' } : undefined}
          onMouseDown={event => { if (!editableTitle || !isOrdinaryPrimaryClick(event)) event.stopPropagation(); }}
          onFocus={event => event.stopPropagation()}
          onClick={event => {
            event.stopPropagation();
            if (editableTitle && event.detail !== 0 && isOrdinaryPrimaryClick(event)) event.preventDefault();
          }}>{node}</a>;
        break;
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

function blockStyle(attrs: RichBlockNode['attrs'],level?:number): CSSProperties | undefined {
  if (!attrs&&!level) return undefined;
  // Домен типизирует attrs абзаца объединением с широкими вариантами; проекция читает их через
  // сужённое представление, а каждое значение всё равно проходит положительный allow-list ниже.
  const source = (attrs??{}) as { readonly align?: unknown; readonly style?: unknown };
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
  const font=rowFontPresentation({...source,level});if(font.family)style.fontFamily=font.family;
  // Standard semantic heading sizes belong to CSS, preserving legacy bare heading markup.
  if(level&&!font.override&&font.size===headingFontSizes[level-1])delete style.fontSize;
  else if(font.size!==undefined)style.fontSize=`${font.size}px`;
  return Object.keys(style).length > 0 ? style as CSSProperties : undefined;
}
function fontFlags(attrs:RichBlockNode['attrs']){const font=rowFontPresentation((attrs??{}) as Record<string,unknown>);return{'data-rich-font-family':font.family?'':undefined,'data-rich-font-size':font.override?'':undefined};}

function renderInline(node: RichInlineNode, key: string, editableTitle: boolean): ReactNode {
  if (node.type === 'hardBreak') return <br key={key} />;
  if (node.type === 'text') {
    // Без marks текст остаётся голой строкой — ровно как ProseMirror кладёт его в DOM.
    if (!node.marks || node.marks.length === 0) return node.text;
    return wrapMarks(node.text, node.marks as readonly Mark[] | undefined, key, editableTitle);
  }
  if (node.type === 'attachment' || node.type === 'image') {
    const label = 'label' in node.attrs ? node.attrs.label : undefined;
    return <span key={key} className="rich-ref">{label ?? node.attrs.asset}</span>;
  }
  // Unknown inline payload: its plain projection only — never a guessed element.
  return <span key={key}>{opaqueText(node)}</span>;
}

function emptyCaretAddress(content: readonly RichInlineNode[] | undefined, address?: string): string | undefined {
  if (address === undefined || content === undefined) return undefined;
  if (content.length === 0) return address;
  return content.some(node => node.type === 'hardBreak') &&
    content.every(node => node.type === 'text' || node.type === 'hardBreak') ? address : undefined;
}

function renderInlines(content: readonly RichInlineNode[] | undefined, keyPrefix: string, editableTitle = false): ReactNode[] {
  // Opaque editor-native containers may omit content. Keep their legacy projection.
  if (content === undefined) return [];
  const inlines = content.map((node, index) => renderInline(node, `${keyPrefix}-${index}`, editableTitle));
  // Match the editor's trailing line box without introducing another stored hard break.
  if (content.length === 0 || content.at(-1)?.type === 'hardBreak') {
    inlines.push(<br key={`${keyPrefix}-line-end`} data-rich-read-line-end="" aria-hidden="true" />);
  }
  return inlines;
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

type SectionDisclosure = ReadonlyMap<string, boolean>;
type OnSectionDisclosure = (section: HTMLDetailsElement) => void;

interface TableRowsProps{table:RichTable;address:string;rows:readonly number[]|undefined;columns:readonly number[]|undefined;pinTop:boolean;pinLeft:boolean;}
const sameIndices=(a:readonly number[]|undefined,b:readonly number[]|undefined)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((value,i)=>value===b[i]);
const ReadonlyTableRows=memo(function ReadonlyTableRows({table,address:key,rows,columns,pinTop,pinLeft}:TableRowsProps){
 return <tbody>{table.content.map((row,rowIndex)=><tr key={`${key}-${rowIndex}`} style={rows&&!rows.includes(rowIndex)?{display:'none'}:pinTop&&rowIndex===0?{position:'sticky',top:0,zIndex:5}:undefined}>
  {row.content.map((cell,cellIndex)=>createElement(row.type==='tableHeaderRow'||cell.attrs?.header?'th':'td',{
   key:`${key}-${rowIndex}-${cellIndex}`,'data-rich-table-cell':/^r-\d+$/.test(key)?`${key.slice(2)}:${rowIndex}:${cellIndex}`:undefined,
   scope:row.type==='tableHeaderRow'?'col':cell.attrs?.header?'row':undefined,colSpan:cell.attrs?.colspan,rowSpan:cell.attrs?.rowspan,
   style:{...(cell.attrs?.width||cell.attrs?.colwidth?{width:cell.attrs?.width??cell.attrs?.colwidth?.reduce((a,b)=>a+b,0)}:{}),...(columns&&!columns.includes(cellIndex)?{display:'none'}:{}),...(pinTop&&rowIndex===0||pinLeft&&cellIndex===0?{position:'sticky',top:pinTop&&rowIndex===0?0:undefined,left:pinLeft&&cellIndex===0?0:undefined,zIndex:pinTop&&rowIndex===0&&pinLeft&&cellIndex===0?4:3,background:'var(--rich-table-pin-background,#fafbf8)'}:{})}
  },renderBlocks(cell.content,`${key}-${rowIndex}-${cellIndex}`)))}
 </tr>)}</tbody>;
},(a,b)=>a.table===b.table&&a.address===b.address&&a.pinTop===b.pinTop&&a.pinLeft===b.pinLeft&&sameIndices(a.rows,b.rows)&&sameIndices(a.columns,b.columns));

function isSectionIcon(event: MouseEvent): boolean {
  return event.target instanceof Element && event.target.hasAttribute('data-rich-section-read-icon');
}

function renderBlocks(content: readonly RichBlockNode[], keyPrefix: string, disclosure?: SectionDisclosure, sectionPrefix?: string, onDisclosureChange?: OnSectionDisclosure): ReactNode[] {
  let sectionIndex = 0;
  let rowIndex = 0;
  return content.map((node, index) => {
    const section = sectionPrefix !== undefined && node.type === 'details' ? { flags: disclosure, path: sectionPrefix + sectionIndex++ } : undefined;
    const caretRow = sectionPrefix !== undefined && (node.type === 'paragraph' || node.type === 'heading')
      ? `${sectionPrefix.replace(/\.$/, '')}|${rowIndex++}` : undefined;
    return renderBlock(node, `${keyPrefix}-${index}`, section, onDisclosureChange, caretRow);
  });
}

function renderBlock(node: RichBlockNode, key: string, disclosure?: { flags: SectionDisclosure | undefined; path: string }, onDisclosureChange?: OnSectionDisclosure, caretRow?: string): ReactNode {
  const tableInnerPath=/^r-\d+-\d+-\d+-(\d+(?:-\d+)*)$/.exec(key)?.[1];
  if (node.type === 'paragraph') return <p key={key} style={blockStyle(node.attrs)} {...fontFlags(node.attrs)}
    data-rich-table-inner-path={tableInnerPath} data-rich-empty-caret-row={emptyCaretAddress(node.content, caretRow)}>{renderInlines(node.content, key)}</p>;
  if (node.type === 'heading') {
    const level = headingLevel(node.attrs);
    const content = renderInlines(node.content, key);
    return createElement(`h${level}`,{key,style:blockStyle(node.attrs,level),...fontFlags(node.attrs),
      'data-rich-table-inner-path': tableInnerPath,'data-rich-empty-caret-row': emptyCaretAddress(node.content, caretRow)},content);
  }
  if (node.type === 'columns') {
    return <div key={key} className="columns">{node.content.map((column, index) => <div key={`${key}-${index}`} className="column">{renderBlocks(column.content, `${key}-${index}`)}</div>)}</div>;
  }
  if (node.type === 'table') {
    const columns=node.content[0]?.content.flatMap(cell=>Array.from({length:cell.attrs?.colspan??1},(_,index)=>cell.attrs?.colwidth?.[index]??(cell.attrs?.width!==undefined?cell.attrs.width/(cell.attrs.colspan??1):undefined)))??[];
    const tableWidth=columns.reduce<number>((total,width)=>total+(width??110),0),fixed=columns.every(width=>width!==undefined);
    return <TablePresentation key={key} table={node} index={/^r-\d+$/.test(key)?Number(key.slice(2)):-1}>{(visible,settings,height,viewportActive)=>(
      <div className="tableWrapper" data-rich-table-index={/^r-\d+$/.test(key)?key.slice(2):undefined} data-rich-table-pinned={viewportActive||undefined} style={viewportActive?{maxHeight:height}:undefined}><table style={fixed?{width:visible?visible.columns.reduce((sum,i)=>sum+(columns[i]??110),0):tableWidth}:{minWidth:visible?visible.columns.reduce((sum,i)=>sum+(columns[i]??110),0):tableWidth}}><colgroup>{columns.map((width,index)=><col key={index} style={{...(width===undefined?{minWidth:110}:{width}),...(!visible||visible.columns.includes(index)?{}:{display:'none'})}}/>)}</colgroup>
        <ReadonlyTableRows table={node} address={key} rows={visible?.rows} columns={visible?.columns} pinTop={settings?.pinTop===true} pinLeft={settings?.pinLeft===true}/>
      </table></div>
    )}</TablePresentation>;
  }
  if (node.type === 'details') {
    const summary = node.content.find(part => part.type === 'detailsSummary');
    const rest = node.content.filter(part => part.type === 'detailsContent');
    const open = (disclosure && disclosure.flags?.get(disclosure.path)) ?? node.attrs?.open === true;
    const titleContent = summary && renderInlines(summary.content, `${key}-s`, onDisclosureChange !== undefined);
    return (
      <details key={key} open={open} data-rich-section-read>
        {summary !== undefined && <summary
          style={summary.attrs?.level?undefined:blockStyle(summary.attrs)}
          {...(!summary.attrs?.level?fontFlags(summary.attrs):{})}
          data-rich-empty-caret-row={emptyCaretAddress(summary.content, disclosure ? `${disclosure.path}|summary` : undefined)}
          aria-label={summary.content.some(inline=>inline.type==='text'?inline.text.trim().length>0:inline.type!=='hardBreak')?undefined:'Секция без заголовка'}
          onMouseDown={event => { if (isSectionIcon(event)) event.stopPropagation(); }}
          onFocus={event => event.stopPropagation()}
          onClick={event => {
            event.preventDefault();
            const keyboardActivation = event.detail === 0 && event.target === event.currentTarget;
            if (!isSectionIcon(event) && !keyboardActivation) return;
            event.stopPropagation();
            const section = event.currentTarget.parentElement;
            if (section instanceof HTMLDetailsElement) {
              section.open = !section.open;
              onDisclosureChange?.(section);
            }
          }}>
          <span data-rich-section-read-icon aria-hidden="true" />
          {summary.attrs?.level?createElement(`h${summary.attrs.level}`,{style:blockStyle(summary.attrs,summary.attrs.level),...fontFlags(summary.attrs)},titleContent):titleContent}
        </summary>}
        {rest.map((part, index) => <div key={`${key}-c${index}`}>{renderBlocks(part.content, `${key}-c${index}`, disclosure?.flags, disclosure ? disclosure.path + '.' : undefined, onDisclosureChange)}</div>)}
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

export const RichReadonlyView=memo(function RichReadonlyView({ document, disclosure, onDisclosureChange,tableViews,tableViewPreferences }: {
  document: RichDocument;
  disclosure?: SectionDisclosure | undefined;
  onDisclosureChange?: OnSectionDisclosure;
  tableViews?:ReadonlyMap<number,RichTableViewState>;
  tableViewPreferences?:RichTableViewPreferences;
}): ReactNode {
  const version=useSyncExternalStore(tableViewPreferences?.subscribe??noSubscribe,tableViewPreferences?.snapshot??noSnapshot,noSnapshot);
  const views=useMemo(()=>tableViewPreferences?new Map(document.content.flatMap((n,i)=>n.type==='table'?[[i,tableViewPreferences.read(i)] as const]:[])):tableViews,[document,tableViews,tableViewPreferences,version]);
  const content=useMemo(()=>renderBlocks(document.content,'r',disclosure,'',onDisclosureChange),[document,disclosure,onDisclosureChange]);
  return <TablePreferences.Provider value={tableViewPreferences}><TableViews.Provider value={views}>{content}</TableViews.Provider></TablePreferences.Provider>;
});

/** Paths count direct section siblings at each depth, including legacy sections. */
export function readSectionDisclosure(surface: HTMLElement): ReadonlyMap<string, boolean> {
  const flags = new Map<string, boolean>();
  const visit = (sections: NodeListOf<HTMLDetailsElement>, prefix: string) => {
    sections.forEach((section, index) => {
      const path = prefix + index;
      flags.set(path, section.open);
      visit(section.querySelectorAll<HTMLDetailsElement>(':scope > div > details[data-rich-section-read]'), path + '.');
    });
  };
  visit(surface.querySelectorAll<HTMLDetailsElement>(':scope > details[data-rich-section-read]'), '');
  return flags;
}
