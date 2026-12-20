import {richTableViewSchema,createRichTableView,validateRichTableView,remapRichTableView,richTableHeaderModes,stableJson,type RichTable,type RichTableViewState} from '@tessera-ts/domain';

export interface PreferenceStorage{getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void;}
export type TableDigest=(value:string)=>Promise<string>;
export interface RichTableViewport{readonly height:number;readonly canPin:boolean;readonly canPinLeft?:boolean;}
export const richTableDigest:TableDigest=async value=>{const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');};
type CoordinateMap=readonly(number|undefined)[];
interface ViewEdge{from:number;to:number;fromRows:number;fromColumns:number;rows:CoordinateMap;columns:CoordinateMap;}
interface Entry{table:RichTable;view:RichTableViewState;generation:number;documentGeneration:number;lineage:number;accepted:RichTable|undefined;epoch:number;nextEpoch:number;known:Map<string,number>;saved:Map<string,number>;pending:Set<Promise<void>>;edges:ViewEdge[];}
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const canonicalJson=new WeakMap<RichTable,string>();
const frozenFragments=new WeakMap<object,string>();
/** Reuse only proven immutable plain JSON; its bytes remain exactly stableJson. */
function frozenJson(value:unknown,visiting=new WeakSet<object>()):string|undefined{
 if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='number')return Number.isFinite(value)?JSON.stringify(value):undefined;
 if(typeof value!=='object')return undefined;const known=frozenFragments.get(value);if(known!==undefined)return known;
 const array=Array.isArray(value),prototype=Object.getPrototypeOf(value);if(!Object.isFrozen(value)||visiting.has(value)||(array?prototype!==Array.prototype:prototype!==Object.prototype&&prototype!==null))return undefined;
 const descriptors=Object.getOwnPropertyDescriptors(value);if(Object.values(descriptors).some(d=>!('value'in d)))return undefined;
 const keys=array?Array.from({length:value.length},(_,i)=>String(i)):Object.keys(descriptors).filter(key=>descriptors[key]!.enumerable).sort(),parts:string[]=[];visiting.add(value);
 try{for(const key of keys){const descriptor=descriptors[key];if(!descriptor||!('value'in descriptor))return undefined;const fragment=frozenJson(descriptor.value,visiting);if(fragment===undefined)return undefined;parts.push(array?fragment:`${JSON.stringify(key)}:${fragment}`);}}finally{visiting.delete(value);}
 const result=array?`[${parts.join(',')}]`:`{${parts.join(',')}}`;frozenFragments.set(value,result);return result;
}
const tableJson=(table:RichTable):string=>{let value=canonicalJson.get(table);if(value===undefined){value=frozenJson(table)??stableJson(table);canonicalJson.set(table,value);}return value;};
const equal=(a:RichTable,b:RichTable)=>a===b||tableJson(a)===tableJson(b);
/** Reconcile a known coordinate transition before publishing either local or saved history. */
function reconcileView(table:RichTable,mapped:RichTableViewState,previous:RichTableViewState):{view:RichTableViewState;message:string}{
 const shape=richTableViewSchema.parse(mapped),messages:string[]=[];
 if(shape.hiddenRows.length<previous.hiddenRows.length||shape.hiddenColumns.length<previous.hiddenColumns.length||shape.filters.length<previous.filters.length)messages.push('Настройки удалённых строк или столбцов убраны.');
 // A validated empty preference has no projection effects. Native canonical inputs
 // have already crossed the strict document adapter; this also tracks edits next
 // to preserved opaque cells without making that legacy table view-editable.
 if(!shape.filters.length&&!shape.hiddenRows.length&&!shape.hiddenColumns.length&&!shape.pinTop&&!shape.pinLeft)return{view:shape,message:messages.join(' ')};
 const headers=richTableHeaderModes(table),hiddenRows=shape.hiddenRows.filter(row=>!headers.top||row!==0);let hiddenColumns=shape.hiddenColumns.filter(column=>!headers.left||column!==0);
 if(hiddenRows.length!==shape.hiddenRows.length||hiddenColumns.length!==shape.hiddenColumns.length)messages.push('Восстановленные заголовки показаны; скрытие полос заголовков снято.');
 if(hiddenColumns.length===table.content[0]!.content.length){hiddenColumns=[];messages.push('Скрытие столбцов сброшено: удалён единственный видимый столбец. Все оставшиеся столбцы показаны.');}
 if(shape.pinTop&&!headers.top||shape.pinLeft&&!headers.left)messages.push('Закрепление отключено для отсутствующих заголовков.');
 return{view:validateRichTableView(table,{...shape,hiddenRows,hiddenColumns,pinTop:shape.pinTop&&headers.top,pinLeft:shape.pinLeft&&headers.left}),message:messages.join(' ')};
}
/** Personal presentation only. Canonical references are immutable inputs, never
 * a second mutable graph. Storage contains only a digest and bounded settings. */
export class RichTableViewPreferences{
 private readonly entries=new Map<number,Entry>();
 private readonly viewports=new Map<number,RichTableViewport>();
 private readonly activeRows=new Map<number,boolean>();
 private readonly retiredAddresses=new Set<number>();
 private rootMappingPending=false;
 private readonly listeners=new Set<()=>void>();
 private version=0;
 private readonly sessionIds=new WeakMap<Entry,number>();
 private nextSessionId=0;
 status='';
 constructor(readonly graphUuid:string|undefined,readonly blockUuid:string,private readonly storage:PreferenceStorage|undefined,private readonly digest:TableDigest=richTableDigest){}
 subscribe=(listener:()=>void):(()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener);};};
 snapshot=():number=>this.version;
 private notify(){this.version++;for(const listener of this.listeners)listener();}
 private key(index:number){if(!Number.isSafeInteger(index)||index<0)throw Error('Некорректный адрес таблицы.');return`tessera.rich-table-view.v1:${encodeURIComponent(this.graphUuid??'session')}:${encodeURIComponent(this.blockUuid)}:${index}`;}
 read(index:number):RichTableViewState{return this.entries.get(index)?.view??createRichTableView();}
 has(index:number):boolean{return this.entries.has(index);}
 /** Ephemeral ownership only; never part of a persisted preference envelope. */
 sessionIdentity(index:number):string|undefined{
  const entry=this.entries.get(index);if(!entry)return undefined;
  let id=this.sessionIds.get(entry);if(id===undefined){id=++this.nextSessionId;this.sessionIds.set(entry,id);}
  return `${id}:${entry.lineage}`;
 }
 indices():readonly number[]{return[...this.entries.keys()];}
 confirmRoot():void{this.rootMappingPending=false;try{for(const index of this.retiredAddresses)this.storage?.removeItem(this.key(index));this.retiredAddresses.clear();}catch{this.status='Личное хранилище настроек недоступно; полный вид можно восстановить.';this.notify();}}
 private entry(index:number,table:RichTable):Entry{this.key(index);let entry=this.entries.get(index);if(!entry){entry={table,view:createRichTableView(),generation:0,documentGeneration:0,lineage:0,accepted:table,epoch:0,nextEpoch:0,known:new Map(),saved:new Map(),pending:new Set(),edges:[]};this.entries.set(index,entry);}return entry;}
 same(index:number,table:RichTable):boolean{const entry=this.entries.get(index);return!!entry&&equal(entry.table,table);}
 viewport(index:number):RichTableViewport|undefined{return this.viewports.get(index);}
 keptActive(index:number):boolean{return this.activeRows.get(index)===true;}
 setKeptActive(index:number,value:boolean):void{if(this.keptActive(index)===value)return;if(value)this.activeRows.set(index,true);else this.activeRows.delete(index);this.notify();}
 setViewport(index:number,value:RichTableViewport|undefined):void{const before=this.viewports.get(index);if(before?.height===value?.height&&before?.canPin===value?.canPin&&before?.canPinLeft===value?.canPinLeft)return;if(value){if(!Number.isFinite(value.height)||value.height<0||value.height>480||typeof value.canPin!=='boolean'||value.canPinLeft!==undefined&&typeof value.canPinLeft!=='boolean')throw Error('Некорректная высота viewport.');this.viewports.set(index,value);}else this.viewports.delete(index);this.notify();}
 readdress(map:CoordinateMap):void{
  const old=new Map(this.entries),layouts=new Map(this.viewports),references=map.filter((i):i is number=>i!==undefined&&old.has(i));this.entries.clear();this.viewports.clear();this.activeRows.clear();this.rootMappingPending=true;for(const index of old.keys())this.retiredAddresses.add(index);
  if(map.some(i=>i!==undefined&&(!Number.isSafeInteger(i)||i<0))||new Set(references).size!==references.length){this.status='Личный вид сброшен: неоднозначное изменение адресов таблиц. Все данные показаны.';this.notify();return;}
  map.forEach((previous,index)=>{const entry=previous===undefined?undefined:old.get(previous);if(entry){entry.generation++;entry.documentGeneration++;this.entries.set(index,entry);const layout=layouts.get(previous!);if(layout)this.viewports.set(index,layout);}});this.notify();
 }
 async load(index:number,table:RichTable,displayed:RichTable=table,ambiguousRoot=false):Promise<void>{
  if(this.entries.has(index))return;
  const entry=this.entry(index,displayed);entry.accepted=table;const generation=entry.generation,current=()=>this.entries.get(index)===entry&&entry.generation===generation;
  try{
   const raw=this.graphUuid?this.storage?.getItem(this.key(index)):null;if(!raw)return;
   if(ambiguousRoot||!equal(table,displayed)){this.status='Личный вид сброшен: восстановленный черновик изменил таблицу без точной карты. Все данные показаны.';return;}
   if(raw.length>64000)throw Error('Настройки слишком большие.');const value:unknown=JSON.parse(raw);
   if(!object(value)||value.version!==1||value.graphUuid!==this.graphUuid||value.blockUuid!==this.blockUuid||value.tablePath!==index||typeof value.canonicalTableSHA256!=='string'||! /^[a-f0-9]{64}$/.test(value.canonicalTableSHA256))throw Error('Неверная версия или адрес настроек.');
   const view=validateRichTableView(table,value.view),hash=await this.digest(tableJson(table));if(!current())return;
   if(hash!==value.canonicalTableSHA256){this.status='Личный вид сброшен: таблица изменилась. Все данные показаны.';return;}
   entry.view=view;this.remember(entry,hash,entry.epoch,true);if(value.resetReason==='external-change')this.status='Личный вид сброшен: внешнее изменение таблицы. Все данные показаны.';
  }catch{if(current())this.status='Личное хранилище настроек недоступно или повреждено; показана полная таблица.';}
  finally{if(current())this.notify();}
 }
 async set(index:number,table:RichTable,view:RichTableViewState,acknowledged?:RichTable):Promise<void>{
  const validated=validateRichTableView(table,view),entry=this.entry(index,table);if(!equal(entry.table,table))entry.documentGeneration++;entry.generation++;entry.table=table;entry.view=validated;this.status='';this.notify();
  if(acknowledged&&equal(table,acknowledged)){entry.accepted=acknowledged;await this.persist(index,entry);}else if(entry.accepted&&equal(entry.accepted,table)){
   // A caller can explicitly omit acknowledgement while it has a pending draft.
   // set without it remains memory-only; acknowledge decides when persistence is safe.
  }
 }
 // Coordinate epochs contain no table snapshots. Text-only edits share an epoch;
 // bounded hashes recognize late ACKs, while saved checkpoints protect recent Undo.
 private remember(entry:Entry,hash:string,epoch:number,saved=false):void{
  entry.known.delete(hash);entry.known.set(hash,epoch);while(entry.known.size>512)entry.known.delete(entry.known.keys().next().value!);
  if(saved){entry.saved.delete(hash);entry.saved.set(hash,epoch);while(entry.saved.size>128)entry.saved.delete(entry.saved.keys().next().value!);}
 }
 private async persist(index:number,entry:Entry,resetReason?:'external-change'):Promise<void>{
  if(this.rootMappingPending)return;
  const generation=entry.generation,table=entry.table,view=entry.view;

  try{const hash=await this.digest(tableJson(table));if(this.rootMappingPending||this.entries.get(index)!==entry||entry.generation!==generation||!entry.accepted||!equal(entry.accepted,table))return;
   if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid digest');
   this.remember(entry,hash,entry.epoch,true);if(!this.storage||!this.graphUuid){this.status='Настройки вида доступны только в этой сессии: хранилище недоступно.';this.notify();return;}
   this.storage.setItem(this.key(index),JSON.stringify({version:1,graphUuid:this.graphUuid,blockUuid:this.blockUuid,tablePath:index,canonicalTableSHA256:hash,view,...(resetReason?{resetReason}:{})}));
  }catch{if(entry.generation===generation){this.status='Не удалось сохранить личный вид в хранилище; настройки действуют в этой сессии.';this.notify();}}
 }
 async local(index:number,table:RichTable,rows?:readonly(number|undefined)[],columns?:readonly(number|undefined)[]):Promise<void>{
  const entry=this.entry(index,table);if(equal(entry.table,table)&&!rows)return;const before=entry.table,beforeEpoch=entry.epoch,seed=entry.known.size===0&&entry.saved.size===0,oldView=entry.view,oldStatus=this.status;
  if(!rows&&!columns&&table.content.length===before.content.length&&table.content[0]!.content.length===before.content[0]!.content.length){rows=table.content.map((_,i)=>i);columns=table.content[0]!.content.map((_,i)=>i);}
  if(rows&&columns){const reconciled=reconcileView(table,remapRichTableView(entry.view,rows,columns),oldView);if(reconciled.message)this.status=reconciled.message;entry.view=stableJson(reconciled.view)===stableJson(oldView)?oldView:reconciled.view;const identity=rows.length===before.content.length&&columns.length===before.content[0]!.content.length&&rows.every((value,i)=>value===i)&&columns.every((value,i)=>value===i);if(!identity){const next=++entry.nextEpoch;entry.edges.push({from:entry.epoch,to:next,fromRows:before.content.length,fromColumns:before.content[0]!.content.length,rows,columns});entry.epoch=next;if(entry.edges.length>128)entry.edges.shift();}}else{entry.view=createRichTableView();entry.epoch=++entry.nextEpoch;entry.edges=[];entry.known.clear();entry.saved.clear();this.status='Личный вид сброшен: координаты таблицы изменились без точной карты.';}
  entry.table=table;entry.generation++;entry.documentGeneration++;if(stableJson(oldView)!==stableJson(entry.view)||entry.view.filters.length||oldStatus!==this.status||before.content.length!==table.content.length||before.content[0]!.content.length!==table.content[0]!.content.length)this.notify();
  const lineage=entry.lineage,epoch=entry.epoch,current=()=>this.entries.get(index)===entry&&entry.lineage===lineage;
  const pending=Promise.all([...(seed?[this.digest(tableJson(before)).then(hash=>{if(current())this.remember(entry,hash,beforeEpoch,true);})]:[]),this.digest(tableJson(table)).then(hash=>{if(current())this.remember(entry,hash,epoch);})]).then(()=>{}).catch(()=>{if(current()){this.status='Хранилище личного вида недоступно; данные таблицы сохранны.';this.notify();}});entry.pending.add(pending);await pending;entry.pending.delete(pending);
 }
 async acknowledge(index:number,table:RichTable,pendingDraft=true):Promise<void>{
  const entry=this.entry(index,table),documentGeneration=entry.documentGeneration,lineage=entry.lineage;await Promise.all([...entry.pending]);if(this.entries.get(index)!==entry||entry.lineage!==lineage)return;if(entry.documentGeneration!==documentGeneration)pendingDraft=true;if(equal(entry.table,table)){entry.accepted=table;await this.persist(index,entry);return;}
  const digestGeneration=entry.documentGeneration;let hash:string|undefined;
  try{hash=await this.digest(tableJson(table));}catch{/* A failed digest cannot prove an own acknowledgement. */}
  if(this.entries.get(index)!==entry||entry.lineage!==lineage||entry.documentGeneration!==digestGeneration)return;
  const target=hash===undefined?undefined:entry.known.get(hash)??entry.saved.get(hash);
  if(!pendingDraft&&target!==undefined){
   const inverse=(map:CoordinateMap,length:number)=>Array.from({length},(_,i)=>{const at=map.indexOf(i);return at<0?undefined:at;});
   const queue=[{epoch:entry.epoch,view:entry.view}],visited=new Set<number>();
   while(queue.length){const current=queue.shift()!;if(visited.has(current.epoch))continue;visited.add(current.epoch);
    if(current.epoch===target){const reconciled=reconcileView(table,current.view,entry.view);entry.table=table;entry.epoch=target;entry.documentGeneration++;entry.accepted=table;entry.view=reconciled.view;if(reconciled.message)this.status=reconciled.message;entry.generation++;this.notify();await this.persist(index,entry);return;}
    for(const edge of entry.edges){if(current.epoch===edge.from)queue.push({epoch:edge.to,view:remapRichTableView(current.view,edge.rows,edge.columns)});if(current.epoch===edge.to)queue.push({epoch:edge.from,view:remapRichTableView(current.view,inverse(edge.rows,edge.fromRows),inverse(edge.columns,edge.fromColumns))});}
   }
  }
  if(pendingDraft&&target!==undefined&&hash!==undefined){entry.accepted=table;this.remember(entry,hash,target,true);return;}
  await this.foreign(index,table);
 }
 async foreign(index:number,table:RichTable):Promise<void>{
  const entry=this.entry(index,table);entry.table=table;entry.documentGeneration++;entry.lineage++;entry.accepted=table;entry.view=createRichTableView();entry.generation++;entry.known.clear();entry.saved.clear();entry.edges=[];entry.epoch=++entry.nextEpoch;this.status='Личный вид сброшен: внешнее изменение таблицы. Все данные показаны.';
  try{this.storage?.removeItem(this.key(index));}catch{/* Full in-memory view remains available. */}this.notify();await this.persist(index,entry,'external-change');
 }
 remove(index:number):void{const entry=this.entries.get(index);if(entry)entry.generation++;this.entries.delete(index);this.viewports.delete(index);this.activeRows.delete(index);try{this.storage?.removeItem(this.key(index));}catch{/* Optional preference storage. */}this.notify();}
}
