import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type MutableRefObject} from 'react';
import {applyRichTableView,assertRichTableViewSupported,createRichTableView,parseRichDocument,richTableHeaderModes,stableJson,type RichDocument,type RichTable,type RichTableFilter,type RichTableKeyMode,type RichTableSortDirection,type RichTableViewState} from '@tessera-ts/domain';
import {sortRichTableCommand,cachedRichTableAt,type RichEditorInstance,type RichTableViewOptions} from '@tessera-ts/editor-ui';
import {TableViewOverlay} from './rich-table-view-overlay.js';
import {RichTableViewPreferences} from './rich-table-view-preferences.js';

// Keep one44px contextual-control target available independently of form size.
const TABLE_VIEW_CONTEXT_RESERVE=44;
const emptyFilter=():RichTableFilter=>({column:0,mode:'text',operator:'contains',value:''});
function browserStorage(){try{return globalThis.localStorage;}catch{return undefined;}}
const enabled=(v:RichTableViewState)=>v.filters.length>0||v.hiddenRows.length>0||v.hiddenColumns.length>0||v.pinTop||v.pinLeft;

/** Bridges immutable snapshots and local presentation. Content still uses the existing editor save path. */
export function useRichTableViews(graph:string|undefined,block:string,initial:RichDocument,accepted:RichDocument,pending:boolean,editor:MutableRefObject<RichEditorInstance|null>,prepare:()=>Promise<boolean>,hostRef:MutableRefObject<HTMLDivElement|null>){
 const host=useCallback(()=>hostRef.current?.closest<HTMLElement>('[data-testid=block-row]')??document.querySelector<HTMLElement>(`[data-testid="block-row"][data-uuid="${block}"]`),[block,hostRef]);
 const store=useMemo(()=>new RichTableViewPreferences(graph,block,browserStorage()),[graph,block]);
 const initialRef=useRef(initial);initialRef.current=initial;
 const adapter=useMemo<RichTableViewOptions>(()=>({read:index=>{const view=store.read(index);return enabled(view)?view:undefined;},viewport:index=>store.viewport(index),onKeepVisible:(index,value)=>store.setKeptActive(index,value),subscribe:store.subscribe,onRootMap:map=>store.readdress(map),onMap:(index,rows,columns,table)=>{void store.local(index,table,rows,columns);}}),[store]);
 const acceptedKey=useMemo(()=>stableJson(accepted),[accepted]),lastAccepted=useRef<{store:RichTableViewPreferences;key:string}|undefined>(undefined);
 useEffect(()=>{if(lastAccepted.current?.store===store&&lastAccepted.current.key===acceptedKey)return;lastAccepted.current={store,key:acceptedKey};const displayed=initialRef.current,addresses=(doc:RichDocument)=>doc.content.flatMap((n,i)=>n.type==='table'?[i]:[]).join(','),ambiguous=addresses(displayed)!==addresses(accepted);if(!pending){store.confirmRoot();for(const index of store.indices())if(accepted.content[index]?.type!=='table')store.remove(index);}accepted.content.forEach((node,index)=>{if(node.type!=='table')return;const current=displayed.content[index];if(!store.has(index))void store.load(index,node,current?.type==='table'?current:node,ambiguous);else void store.acknowledge(index,node,pending);});},[acceptedKey,accepted,pending,store]);
 const tables=initial.content.flatMap((node,index)=>node.type==='table'?[{table:node,index}]:[]);
 const views=new Map(tables.map(({index})=>[index,store.read(index)]));
 const local=(doc:RichDocument)=>doc.content.forEach((node,index)=>{if(node.type==='table'&&!store.same(index,node))void store.local(index,node);});
 const panels=tables.map(({table,index},ordinal)=><TableViewPanel key={index} block={block} host={host} index={index} ordinal={ordinal+1} table={table} accepted={accepted.content[index]?.type==='table'?accepted.content[index]:undefined} store={store} editor={editor} prepare={prepare}/>);
 const acknowledge=useCallback(async(value:unknown,pendingDraft:boolean)=>{let doc:RichDocument;try{doc=parseRichDocument(value);}catch{return;}if(!pendingDraft){store.confirmRoot();for(const index of store.indices())if(doc.content[index]?.type!=='table')store.remove(index);}await Promise.all(doc.content.flatMap((node,index)=>node.type==='table'?[store.acknowledge(index,node,pendingDraft).catch(()=>store.foreign(index,node))]:[]));},[store]);
 return{adapter,views,panels,local,store,acknowledge,hasTables:tables.length>0};
}

function TableViewPanel({table,index,ordinal,accepted,store,editor,prepare,block,host}:{block:string;host:()=>HTMLElement|null;table:RichTable;index:number;ordinal:number;accepted:RichTable|undefined;store:RichTableViewPreferences;editor:MutableRefObject<RichEditorInstance|null>;prepare:()=>Promise<boolean>}){
 useSyncExternalStore(store.subscribe,store.snapshot,store.snapshot);
 const panelRef=useRef<HTMLDivElement>(null);
 const [section,setSection]=useState("Сортировка");
 const [column,setColumn]=useState(0),[mode,setMode]=useState<RichTableKeyMode>('text'),[conditions,setConditions]=useState<RichTableFilter[]>(()=>store.read(index).filters.length?store.read(index).filters:[emptyFilter()]);
 const [rowToHide,setRowToHide]=useState(0),[columnToHide,setColumnToHide]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [,refreshSelection]=useState(0),liveEditor=editor.current&&!editor.current.isDestroyed?editor.current:undefined;
 useEffect(()=>{if(!liveEditor)return;const dom=liveEditor.view.dom,update=()=>refreshSelection(value=>value+1);liveEditor.on('selectionUpdate',update);dom.addEventListener('compositionstart',update);dom.addEventListener('compositionend',update);return()=>{liveEditor.off('selectionUpdate',update);dom.removeEventListener('compositionstart',update);dom.removeEventListener('compositionend',update);};},[liveEditor]);
 const displayed=editor.current&&!editor.current.isDestroyed?cachedRichTableAt(editor.current.state,index)??table:table;
 const sessionIdentity=store.sessionIdentity(index),currentSession=()=>sessionIdentity!==undefined&&store.sessionIdentity(index)===sessionIdentity;
 const priorSession=useRef(sessionIdentity);
 const view=store.read(index),header=richTableHeaderModes(displayed),{projection,unavailable}=useMemo(()=>{try{return{projection:applyRichTableView(displayed,view),unavailable:''};}catch(e){return{projection:{matched:0,total:0,manualHidden:0,rows:[] as number[],columns:[] as number[]},unavailable:e instanceof Error?e.message:'Сохранённая таблица недоступна для изменения вида.'};}},[displayed,view]);
 const appliedDraft=view.filters.length?view.filters:[emptyFilter()],appliedKey=stableJson(view.filters);
 useLayoutEffect(()=>{if(priorSession.current!==undefined&&priorSession.current!==sessionIdentity){setConditions(view.filters.length?view.filters:[emptyFilter()]);setError('Таблица изменилась. Откройте настройки актуальной таблицы.');}priorSession.current=sessionIdentity;},[sessionIdentity]);
 const lastApplied=useRef({key:appliedKey,draftKey:stableJson(appliedDraft)});
 useEffect(()=>{
  if(lastApplied.current.key===appliedKey)return;
  const previous=lastApplied.current;lastApplied.current={key:appliedKey,draftKey:stableJson(appliedDraft)};
  setConditions(current=>stableJson(current)===previous.draftKey?appliedDraft:current);
 },[appliedKey,view.filters]);
 useEffect(()=>{
  const root=host();if(!root)return;if(!view.pinTop&&!view.pinLeft){store.setViewport(index,undefined);return;}
  const pane=root.closest<HTMLElement>('main');
  const measure=()=>{if(!root.isConnected)return;const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1,table=root?.querySelector<HTMLElement>(`[data-rich-table-index="${index}"] table`),wrapper=table?.closest<HTMLElement>('.tableWrapper'),rows=table?Array.from(table.querySelectorAll('tr')).filter(row=>getComputedStyle(row).display!=='none'):[],top=header.top?(rows[0]?.getBoundingClientRect().height??32)/zoom:0,dataRow=rows[header.top?1:0],minimum=top+(dataRow?dataRow.getBoundingClientRect().height/zoom:0)+12,paneTop=Math.max(0,pane?.getBoundingClientRect().top??0),available=(window.innerHeight-paneTop)/zoom-48-TABLE_VIEW_CONTEXT_RESERVE,height=Math.max(0,Math.min(480,Math.floor(available))),leftWidth=header.left?(rows[0]?.cells[0]?.getBoundingClientRect().width??0)/zoom:0,minimumOtherColumn=projection.columns.some(column=>column!==0)?24:0;store.setViewport(index,{height,canPin:height>=minimum,canPinLeft:!view.pinLeft||!wrapper||wrapper.clientWidth>=leftWidth+minimumOtherColumn});};
  const resize=new ResizeObserver(measure);if(pane)resize.observe(pane);const wrapper=root?.querySelector<HTMLElement>(`[data-rich-table-index="${index}"]`);if(wrapper)resize.observe(wrapper);if(root)resize.observe(root);const measuredTable=root?.querySelector<HTMLElement>(`[data-rich-table-index="${index}"] table`);if(measuredTable)resize.observe(measuredTable);const zoomObserver=new MutationObserver(measure);zoomObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style']});window.addEventListener('resize',measure);const frame=requestAnimationFrame(measure);measure();return()=>{resize.disconnect();zoomObserver.disconnect();window.removeEventListener('resize',measure);cancelAnimationFrame(frame);};
 },[store,index,liveEditor,view.pinTop,view.pinLeft,header.top,header.left,projection.rows.length,projection.columns.length,host]);
 const change=(next:RichTableViewState)=>{if(!currentSession())return;try{setError('');if(liveEditor&&!liveEditor.isDestroyed)liveEditor.view.dom.dispatchEvent(new Event('tessera:table-cancel-resize'));void store.set(index,displayed,next,accepted).catch(e=>setError(e instanceof Error?e.message:String(e)));}catch(e){setError(e instanceof Error?e.message:String(e));}};
 const sortReason=unavailable||(!liveEditor?'Откройте редактирование таблицы.':liveEditor.view.composing?'Завершите составной ввод.':!liveEditor.state.selection.empty?'Сначала снимите выделение нескольких ячеек или текста.':'');
 const hideReason=(axis:'row'|'column',target:number)=>unavailable||(axis==='row'&&header.top&&target===0||axis==='column'&&header.left&&target===0?'Нельзя скрыть полосу заголовков.':axis==='column'&&!view.hiddenColumns.includes(target)&&table.content[0]!.content.length-view.hiddenColumns.length<=1?'Нельзя скрыть последний видимый столбец.':'');
 const sort=async(direction:RichTableSortDirection)=>{
  const live=editor.current;if(!currentSession()||!live||live.isDestroyed||live.view.composing||busy)return;live.view.dom.dispatchEvent(new Event('tessera:table-cancel-resize'));const command=sortRichTableCommand(column,mode,direction,setError,index);setError('');
  if(!command(live.state))return;const doc=live.state.doc;setBusy(true);
  try{if(!await prepare()||!currentSession()||live.isDestroyed||!live.state.doc.eq(doc))return;
   // Native sorting remaps the inactive DOM selection and requests scrolling.
   // Keep the viewport owned by the focused settings control during that sync dispatch.
   const active=live.view.dom.ownerDocument.activeElement,owned=active instanceof Element&&active.closest(`[data-table-owner-block="${block}"]`);
   const offsets:{element:Element;top:number;left:number}[]=[];let position=0;for(let i=0;i<index;i++)position+=live.state.doc.child(i).nodeSize;const tableDOM=live.view.nodeDOM(position);
   if(owned)for(let element=tableDOM instanceof Element?tableDOM:live.view.dom;element;element=element.parentElement!){offsets.push({element,top:element.scrollTop,left:element.scrollLeft});}
   try{command(live.state,tr=>live.view.dispatch(tr));}finally{if(owned&&live.view.dom.ownerDocument.activeElement===active)for(const offset of offsets){if(offset.element.scrollTop!==offset.top)offset.element.scrollTop=offset.top;if(offset.element.scrollLeft!==offset.left)offset.element.scrollLeft=offset.left;}}
  }finally{setBusy(false);}
 };
 const updateCondition=(at:number,patch:Partial<RichTableFilter>)=>setConditions(list=>list.map((f,i)=>i===at?{...f,...patch}:f));
 const copy=(mode:'full'|'visible')=>{const live=editor.current;if(!currentSession()||!live)return;live.view.focus();live.view.dom.dispatchEvent(new CustomEvent('tessera:table-copy-mode',{detail:{mode,table:index}}));live.view.dom.ownerDocument.execCommand('copy');};
 const columnCount=table.content[0]?.content.length??0,rowCount=table.content.length;
 const columns=useMemo(()=>Array.from({length:columnCount},(_,c)=><option key={c} value={String(c)}>{c+1}</option>),[columnCount]);
 const rowChoices=useMemo(()=>Array.from({length:rowCount},(_,r)=><option key={r} value={r}>{r+1}</option>),[rowCount]);
 return <TableViewOverlay status={<div role="log" aria-live="polite" aria-label="Состояние личного вида">{unavailable||`Совпало: ${projection.matched} из ${projection.total}. Скрыто вручную строк: ${view.hiddenRows.length}, столбцов: ${view.hiddenColumns.length}.`}{!unavailable&&projection.rows.length<=(header.top?1:0)?' Нет строк. Очистите фильтры или нажмите «Показать всё».':''}{store.keptActive(index)?' Редактируемая строка временно показана до выхода из неё.':''}{(view.pinTop||view.pinLeft)&&store.viewport(index)?.canPin===false?' Недостаточно высоты для шапки и строки: закрепление временно отключено.':''}{view.pinLeft&&store.viewport(index)?.canPin!==false&&store.viewport(index)?.canPinLeft===false?' Недостаточно ширины для шапки и ячейки: закрепление слева временно отключено.':''} {store.status}</div>} sessionIdentity={sessionIdentity} currentSession={currentSession} block={block} index={index} ordinal={ordinal} host={host} editor={editor} active={enabled(view)} empty={projection.rows.length<=(header.top?1:0)} onReveal={()=>change({...view,hiddenRows:[],hiddenColumns:[],filters:[]})}><div ref={panelRef} role="group" aria-label={`Личный вид таблицы ${ordinal}`} className="rich-table-view-panel" data-rich-table-view-controls>
  <nav aria-label="Разделы вида таблицы">{["Сортировка","Фильтры","Видимость","Закрепление"].map(name=><button type="button" key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name}</button>)}</nav>
   <p>Фильтры, скрытие и закрепление сохраняются только на этом устройстве. Сортировка меняет сохранённый порядок всех строк, включая скрытые. Доступна отмена.</p>
   <div className="rich-table-view-fields" hidden={section!=="Сортировка"}>
    <label>Столбец сортировки<select aria-label="Столбец сортировки" value={column} onChange={e=>setColumn(Number(e.target.value))}>{columns}</select></label>
    <label>Тип сортировки<select aria-label="Тип сортировки" value={mode} onChange={e=>setMode(e.target.value as RichTableKeyMode)}><option value="text">Текст</option><option value="number">Число</option><option value="date">Дата ISO</option></select></label>
    <button type="button" disabled={!!sortReason||busy} title={sortReason||'Все строки, включая скрытые; доступна отмена'} onClick={()=>void sort('asc')}>Сортировать по возрастанию</button>
    <button type="button" disabled={!!sortReason||busy} title={sortReason||'Все строки, включая скрытые; доступна отмена'} onClick={()=>void sort('desc')}>Сортировать по убыванию</button>
   </div>
   <fieldset disabled={!!unavailable} hidden={section!=="Фильтры"}><legend>Фильтры: все условия одновременно</legend>
    {conditions.map((f,i)=><div key={i} className="rich-table-view-fields">
     <label>Столбец<select aria-label={`Столбец фильтра ${i+1}`} value={f.column} onChange={e=>updateCondition(i,{column:Number(e.target.value)})}>{columns}</select></label>
     <label>Тип<select aria-label={`Тип фильтра ${i+1}`} value={f.mode} onChange={e=>updateCondition(i,{mode:e.target.value as RichTableKeyMode,operator:'equals'})}><option value="text">Текст</option><option value="number">Число</option><option value="date">Дата ISO</option></select></label>
     <label>Условие<select aria-label={`Условие фильтра ${i+1}`} value={f.operator} onChange={e=>updateCondition(i,{operator:e.target.value as RichTableFilter['operator']})}>
      {(['equals',...(f.mode==='text'?['contains']:f.mode==='number'?['lt','gt']:['before','after']),'empty','notEmpty'] as RichTableFilter['operator'][]).map(op=><option key={op} value={op}>{{equals:'Равно',contains:'Содержит',lt:'Меньше',gt:'Больше',before:'Раньше',after:'Позже',empty:'Пусто',notEmpty:'Не пусто'}[op]}</option>)}
     </select></label>
     <label>Значение<input aria-label={`Значение фильтра ${i+1}`} maxLength={1000} value={f.value} disabled={['empty','notEmpty'].includes(f.operator)} onChange={e=>updateCondition(i,{value:e.target.value})}/></label>
     <button type="button" aria-label={`Удалить условие ${i+1}`} onClick={()=>setConditions(list=>list.filter((_,n)=>n!==i))}>Убрать</button>
    </div>)}
    <button type="button" disabled={conditions.length>=10} title={conditions.length>=10?'Максимум 10 условий':undefined} onClick={()=>setConditions(list=>[...list,emptyFilter()])}>Добавить условие</button>
    <button type="button" onClick={()=>change({...view,filters:conditions})}>Применить фильтры</button>
    <button type="button" onClick={()=>{setConditions(view.filters.length?view.filters:[emptyFilter()]);setError('');}}>Отменить ввод фильтров</button>
    <button type="button" onClick={()=>{change({...view,filters:[]});setConditions([emptyFilter()]);}}>Очистить фильтры</button>
   </fieldset>
   <div className="rich-table-view-fields" hidden={section!=="Видимость"}>
    <label>Скрыть строку<select aria-label="Скрыть строку" value={rowToHide} onChange={e=>setRowToHide(Number(e.target.value))}>{rowChoices}</select></label>
    <button type="button" title={hideReason('row',rowToHide)} disabled={!!hideReason('row',rowToHide)} onClick={()=>change({...view,hiddenRows:[...new Set([...view.hiddenRows,rowToHide])]})}>Скрыть выбранную строку</button>
    <label>Скрыть столбец<select aria-label="Скрыть столбец" value={columnToHide} onChange={e=>setColumnToHide(Number(e.target.value))}>{columns}</select></label>
    <button type="button" title={hideReason('column',columnToHide)} disabled={!!hideReason('column',columnToHide)} onClick={()=>change({...view,hiddenColumns:[...new Set([...view.hiddenColumns,columnToHide])]})}>Скрыть выбранный столбец</button>
    {view.hiddenRows.map(r=><button type="button" key={`r${r}`} onClick={()=>change({...view,hiddenRows:view.hiddenRows.filter(n=>n!==r)})}>Показать строку {r+1}</button>)}
    {view.hiddenColumns.map(c=><button type="button" key={`c${c}`} onClick={()=>change({...view,hiddenColumns:view.hiddenColumns.filter(n=>n!==c)})}>Показать столбец {c+1}</button>)}
   </div>
   <div className="rich-table-view-fields">
    <div hidden={section!=="Закрепление"}><button type="button" aria-pressed={view.pinTop} disabled={!!unavailable||!header.top} title={unavailable||(!header.top?'Нет верхней шапки заголовков':'Закрепить в пределах таблицы')} onClick={()=>change({...view,pinTop:!view.pinTop})}>Закрепить шапку сверху</button>
    <button type="button" aria-pressed={view.pinLeft} disabled={!!unavailable||!header.left} title={unavailable||(!header.left?'Нет левой шапки заголовков':'Закрепить в пределах таблицы')} onClick={()=>change({...view,pinLeft:!view.pinLeft})}>Закрепить шапку слева</button>
    </div><button type="button" onClick={()=>{change({...view,hiddenRows:[],hiddenColumns:[],filters:[]});setConditions([emptyFilter()]);}}>Показать всё</button>
    <button type="button" onClick={()=>{change(createRichTableView());setConditions([emptyFilter()]);}}>Сбросить вид</button>
    <button type="button" disabled={!liveEditor} title={liveEditor?'Включая скрытые строки и столбцы':'Откройте редактирование таблицы'} onClick={()=>copy('full')}>Копировать всю таблицу</button>
    <button type="button" disabled={!liveEditor||!!unavailable||projection.rows.length<=(header.top?1:0)} title={!liveEditor?'Откройте редактирование таблицы':projection.rows.length<=(header.top?1:0)?'Нет видимых строк данных':'Копировать только показанные строки и столбцы'} onClick={()=>copy('visible')}>Копировать видимую часть</button>
   </div>


  {error&&<div role="alert">{error}</div>}
 </div></TableViewOverlay>;
}
