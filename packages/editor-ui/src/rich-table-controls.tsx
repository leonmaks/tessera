import {EditorMenuGroup} from './editor-menu-popover.js';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {Editor} from '@tiptap/core';
import {TextSelection,type Command} from '@tiptap/pm/state';
import {CellSelection} from '@tiptap/pm/tables';
import {closeHistory} from '@tiptap/pm/history';
import {richTableViewStructureReason} from './rich-table-selection.js';
import {clearRichTableCells} from './rich-table-clipboard.js';
import type {RichTableHeaders} from '@tessera-ts/domain';
import {insertRichTable,tableInsertionReason,changeRichTable,richTableAtSelection,tableActionReason,tableChangeReason,tableHeaderModes,toggleRichTableHeader,setRichTableColumnWidth,exitRichTable,tableCellPosition,type RichTableAction} from './rich-table-extension.js';

interface Props{readonly children?:ReactNode;readonly editor:Editor|undefined|null;readonly beforeAction:()=>Promise<boolean>;readonly onBoundary:()=>void;readonly onMutation:()=>void;}
const actions:readonly [RichTableAction,string][]=[['addRowBefore','Строка выше'],['addRowAfter','Строка ниже'],['addColumnBefore','Столбец слева'],['addColumnAfter','Столбец справа'],['deleteRow','Удалить строку'],['deleteColumn','Удалить столбец'],['moveRowUp','Переместить строку выше'],['moveRowDown','Переместить строку ниже'],['moveColumnLeft','Переместить столбец влево'],['moveColumnRight','Переместить столбец вправо'],['deleteTable','Удалить таблицу']];

export function RichTableControls({editor,beforeAction,onBoundary,onMutation,children}:Props):ReactNode{
 const[rows,setRows]=useState(3),[columns,setColumns]=useState(3),[headers,setHeaders]=useState<RichTableHeaders>('top');
 const[busy,setBusy]=useState(false),[error,setError]=useState(''),[width,setWidth]=useState('');
 const[,refresh]=useState(0),widthFocused=useRef(false),cancelResize=useRef<(()=>void)|undefined>(undefined),finishResize=useRef<(()=>void)|undefined>(undefined);
 useEffect(()=>()=>finishResize.current?.(),[editor]);
 useEffect(()=>{if(!editor||editor.isDestroyed)return;const dom=editor.view.dom,cancel=()=>cancelResize.current?.();dom.addEventListener('tessera:table-cancel-resize',cancel);return()=>dom.removeEventListener('tessera:table-cancel-resize',cancel);},[editor]);
 useEffect(()=>{if(!editor)return;const update=()=>refresh(value=>value+1);editor.on('transaction',update);return()=>{editor.off('transaction',update);};},[editor]);
 const context=editor&&!editor.isDestroyed?richTableAtSelection(editor.state):undefined;
 const modes=context&&tableHeaderModes(context.node);
 const currentWidth=context?.node.child(context.row).child(context.column).attrs.colwidth?.[0]??context?.node.child(context.row).child(context.column).attrs.width;
 useEffect(()=>{if(!widthFocused.current)setWidth(typeof currentWidth==='number'?String(currentWidth):'');},[currentWidth,context?.column,context?.row]);
 const available=!!editor&&!editor.isDestroyed&&editor.isEditable;
 const listDepth=editor?Array.from({length:editor.state.selection.$from.depth},(_,i)=>editor.state.selection.$from.node(i+1).type.name).filter(name=>name==='bulletList'||name==='orderedList').length:0;
 const insertionReason=available?tableInsertionReason(editor.state):'Редактор не готов';
 const reason=available?tableActionReason(editor.state):'Редактор не готов';
 const headerReason=reason||(available?richTableViewStructureReason(editor.state):'');
 async function run(command:Command,structural=true){
  if(!editor||editor.isDestroyed||busy)return;
  try{if(!command(editor.state))return;}catch(value){setError(value instanceof Error?value.message:'Не удалось изменить таблицу');return;}
  const original=editor,document=editor.state.doc,bookmark=editor.state.selection.getBookmark();
  setBusy(true);setError('');
  try{
   if(structural&&!await beforeAction())return;
   if(original.isDestroyed||!original.view.dom.isConnected||!original.state.doc.eq(document))throw Error('Содержимое изменилось. Повторите действие в актуальной ячейке.');
   original.view.dispatch(original.state.tr.setSelection(bookmark.resolve(original.state.doc)).setMeta('addToHistory',false));
   let changed=false;command(original.state,tr=>{if(tr.docChanged){changed=true;onMutation();}original.view.dispatch(tr);});if(changed)original.view.dispatch(closeHistory(original.state.tr));original.view.focus();
  }catch(value){setError(value instanceof Error?value.message:'Не удалось изменить таблицу');}
  finally{setBusy(false);}
 }
 const preservePointer=(event:React.MouseEvent)=>{if(event.target instanceof Element&&event.target.closest('button'))event.preventDefault();};
 const startResize=(event:React.PointerEvent)=>{
  if(!editor||!context||reason||busy||event.button!==0)return;event.preventDefault();cancelResize.current?.();
  onBoundary();
  const original=editor,doc=editor.state.doc,selection=editor.state.selection,position=context.position,column=context.column;
  const dom=editor.view.nodeDOM(position);if(!(dom instanceof Element))return;
  const table=dom.matches('table')?dom:dom.querySelector('table');if(!table)return;
  const cells=[...table.querySelectorAll('tr')].map(row=>row.children[column]).filter((cell):cell is HTMLElement=>cell instanceof HTMLElement);
  const zoom=Number.parseFloat(getComputedStyle(editor.view.dom.ownerDocument.documentElement).zoom)||1;
  const col=table.querySelector('colgroup')?.children[column],columnStyle=col instanceof HTMLElement?col.style.cssText:undefined,tableStyle={width:(table as HTMLElement).style.width,minWidth:(table as HTMLElement).style.minWidth};
  const start=event.clientX,initial=Number(currentWidth)||(cells[0]?.getBoundingClientRect().width??100)/zoom;
  let value=Math.round(initial),active=true;
  const move=(input:PointerEvent)=>{value=Math.max(1,Math.min(100000,Math.round(initial+(input.clientX-start)/zoom)));if(col instanceof HTMLElement){col.style.width=value+'px';col.style.minWidth='';}for(const key of ['width','minWidth']as const)if(tableStyle[key].endsWith('px'))(table as HTMLElement).style[key]=Math.max(1,Number.parseFloat(tableStyle[key])+value-initial)+'px';};
  const cancel=()=>{if(!active)return;active=false;if(col instanceof HTMLElement&&columnStyle!==undefined)col.style.cssText=columnStyle;(table as HTMLElement).style.width=tableStyle.width;(table as HTMLElement).style.minWidth=tableStyle.minWidth;window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key,true);original.view.dom.removeEventListener('tessera:table-finish-resize',finish);cancelResize.current=undefined;finishResize.current=undefined;};
  const finish=()=>{if(!active)return;cancel();if(!original.isDestroyed&&original.state.doc.eq(doc)&&original.state.selection.eq(selection)&&value!==Math.round(initial)){setRichTableColumnWidth(value)(original.state,tr=>{onMutation();original.view.dispatch(tr);});original.view.dispatch(closeHistory(original.state.tr));}};
  const key=(input:KeyboardEvent)=>{if(input.key==='Escape'){input.preventDefault();input.stopPropagation();cancel();original.view.focus();}};
  cancelResize.current=cancel;finishResize.current=finish;original.view.dom.addEventListener('tessera:table-finish-resize',finish);window.addEventListener('pointermove',move);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);window.addEventListener('keydown',key,true);
 };
 const format=(action:(editor:Editor)=>boolean)=>{if(!editor||busy)return;onMutation();action(editor);editor.view.focus();};
 const selectCell:Command=(state,dispatch)=>{const table=richTableAtSelection(state);if(!table)return false;if(dispatch)dispatch(state.tr.setSelection(CellSelection.create(state.doc,tableCellPosition(table,table.row,table.column))).setMeta('addToHistory',false));return true;};
 const actionButtons=(names:readonly RichTableAction[])=>actions.filter(([action])=>names.includes(action)).map(([action,label])=>{const unavailable=tableChangeReason(editor!.state,action);return <button data-rich-menu-focus type="button" key={action} aria-label={label} title={unavailable||label} disabled={busy||!!unavailable} onClick={()=>{void run(changeRichTable(action));}}>{label}</button>;});
 return <span className="rich-table-controls" role="group" aria-label="Таблица" onMouseDown={preservePointer} onKeyDown={event=>{if(event.key!=='Escape'&&event.target instanceof Element&&event.target.closest('input,select'))event.stopPropagation();}}>
  <EditorMenuGroup label="Вставка" icon="insert" hint="Вставка: таблица, текст из буфера и секция">
  <label>Строки <input data-rich-menu-focus type="number" min="1" max="100" aria-label="Строк в новой таблице" value={rows} onChange={event=>setRows(Number(event.currentTarget.value))}/></label>
  <label>Столбцы <input data-rich-menu-focus type="number" min="1" max="50" aria-label="Столбцов в новой таблице" value={columns} onChange={event=>setColumns(Number(event.currentTarget.value))}/></label>
  <select data-rich-menu-focus aria-label="Шапка новой таблицы" value={headers} onChange={event=>setHeaders(event.currentTarget.value as RichTableHeaders)}><option value="top">Таблица — заголовки сверху</option><option value="left">Характеристики слева</option><option value="both">Матрица</option><option value="none">Без заголовков</option></select>
  <button data-rich-menu-focus type="button" aria-label="Вставить таблицу" disabled={!available||!!insertionReason||busy||!Number.isInteger(rows)||!Number.isInteger(columns)||rows<1||rows>100||columns<1||columns>50} title={insertionReason||'Вставить таблицу в позиции курсора'} onClick={()=>{void run(insertRichTable({rows,columns,headers}));}}>＋ Таблица</button>
  <button data-rich-menu-focus type="button" aria-label="Вставить таблицу из буфера" disabled={!available||!context&&!!insertionReason} onClick={()=>{editor?.view.dom.dispatchEvent(new Event('tessera:table-paste-mode',{bubbles:true}));editor?.view.focus();setError('Вставьте TSV сочетанием Ctrl+V. Ctrl+Shift+V сохранит буквальный текст.');}}>Вставить TSV</button>
<hr/>{children}
  </EditorMenuGroup>
  {context&&<EditorMenuGroup label="Таблица" icon="table" hint="Таблица: строки, столбцы, ячейки и копирование">
   <EditorMenuGroup label="Строки" icon="rows" compact={false}>
    {actionButtons(['addRowBefore','addRowAfter','moveRowUp','moveRowDown','deleteRow'])}
   </EditorMenuGroup>
   <EditorMenuGroup label="Столбцы" icon="columns" compact={false}>
    {actionButtons(['addColumnBefore','addColumnAfter','moveColumnLeft','moveColumnRight','deleteColumn'])}
   <label>Ширина <input data-rich-menu-focus type="number" aria-label="Ширина столбца" min="1" max="100000" value={width} disabled={busy||!!reason} onFocus={()=>{widthFocused.current=true;}} onChange={event=>setWidth(event.currentTarget.value)} onBlur={()=>{widthFocused.current=false;if(width&&Number(width)!==currentWidth)void run(setRichTableColumnWidth(Number(width)));}} onKeyDown={event=>{event.stopPropagation();if(event.key==='Enter'){event.preventDefault();widthFocused.current=false;void run(setRichTableColumnWidth(Number(width)));}else if(event.key==='Escape'){event.preventDefault();widthFocused.current=false;setWidth(typeof currentWidth==='number'?String(currentWidth):'');editor?.view.focus();}}}/></label>
   <span role="separator" aria-label="Изменить ширину столбца" aria-orientation="vertical" aria-valuemin={1} aria-valuemax={100000} aria-valuenow={typeof currentWidth==='number'?currentWidth:undefined} tabIndex={0} className="rich-table-width-handle" title="Потяните для изменения ширины. Стрелки — 10 px, Escape — отмена." onPointerDown={startResize} onKeyDown={event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopPropagation();void run(setRichTableColumnWidth(Math.max(1,(Number(currentWidth)||100)+(event.key==='ArrowRight'?10:-10))));}}}>↔</span>
   </EditorMenuGroup>
   <EditorMenuGroup label="Ячейки" icon="cells" compact={false}>
   <button data-rich-menu-focus type="button" aria-label="Маркированный список" onClick={()=>format(value=>value.commands.toggleBulletList())}>• Список</button>
   <button data-rich-menu-focus type="button" aria-label="Нумерованный список" onClick={()=>format(value=>value.commands.toggleOrderedList())}>1. Список</button>
   <button data-rich-menu-focus type="button" aria-label="Увеличить отступ списка" disabled={listDepth>=8||!editor?.can().sinkListItem('listItem')} title={listDepth>=8?'Максимальная вложенность: 8 уровней':''} onClick={()=>format(value=>value.commands.sinkListItem('listItem'))}>Отступ +</button>
   <button data-rich-menu-focus type="button" aria-label="Уменьшить отступ списка" onClick={()=>format(value=>value.commands.liftListItem('listItem'))}>Отступ −</button>
   <button data-rich-menu-focus type="button" aria-label="Новый абзац в ячейке" onClick={()=>format(value=>value.chain().splitBlock().setParagraph().run())}>Новый абзац</button>
   <button data-rich-menu-focus type="button" aria-label="Выделить ячейку" onClick={()=>{void run(selectCell,false);}}>Выделить ячейку</button>
   <button data-rich-menu-focus type="button" aria-label="Очистить ячейки" disabled={!!reason||busy} onClick={()=>{void run(clearRichTableCells);}}>Очистить ячейки</button>
   <button data-rich-menu-focus type="button" aria-label="После таблицы" onClick={()=>{void run(exitRichTable,false);}}>После таблицы</button>
   </EditorMenuGroup>
   <EditorMenuGroup label="Копирование" icon="copy" compact={false}>
   <button data-rich-menu-focus type="button" aria-label="Копировать таблицу" onClick={()=>{editor?.view.focus();editor?.view.dom.dispatchEvent(new CustomEvent('tessera:table-copy-mode',{detail:'full'}));editor?.view.dom.ownerDocument.execCommand('copy');}}>Копировать всё HTML/TSV</button>
   <button data-rich-menu-focus type="button" aria-label="Копировать таблицу в Markdown" onClick={()=>{editor?.view.focus();editor?.view.dom.dispatchEvent(new CustomEvent('tessera:table-copy-mode',{detail:'markdown'}));editor?.view.dom.ownerDocument.execCommand('copy');}}>Копировать Markdown</button>
   </EditorMenuGroup>
   <EditorMenuGroup label="Заголовки" icon="headers" compact={false}>
   <button data-rich-menu-focus type="button" aria-label="Заголовки сверху" aria-pressed={modes?.top} disabled={!!headerReason||busy} title={headerReason} onClick={()=>{void run(toggleRichTableHeader('top'));}}>Шапка сверху</button>
   <button data-rich-menu-focus type="button" aria-label="Заголовки слева" aria-pressed={modes?.left} disabled={!!headerReason||busy} title={headerReason} onClick={()=>{void run(toggleRichTableHeader('left'));}}>Шапка слева</button>
   </EditorMenuGroup>
   <hr/>{actionButtons(['deleteTable'])}
  </EditorMenuGroup>}
  {error&&<span className="editor-menu-notice" role="alert">{error}</span>}
 </span>;
}
