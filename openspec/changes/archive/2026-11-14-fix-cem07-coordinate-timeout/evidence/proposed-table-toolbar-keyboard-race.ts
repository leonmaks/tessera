import {z} from 'zod';

export interface TableMenuScheduleFixture {readonly ordinal:number;readonly releaseAfterMs:number;}
export const tableMenuScheduleStateSchema=z.strictObject({keyboardEvents:z.number().int().nonnegative(),held:z.number().int().nonnegative(),executed:z.number().int().nonnegative(),cancelled:z.number().int().nonnegative(),releasedBy:z.enum(['none','pointerdown','deadline']),trustedTableClicks:z.number().int().nonnegative(),order:z.array(z.string())});

/** Deterministic browser event ordering only; all actual application callbacks remain intact. */
export function installKeyboardTableMenuSchedule(fixture:TableMenuScheduleFixture):void{
 const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
 const state={keyboardEvents:0,held:0,executed:0,cancelled:0,releasedBy:'none' as 'none'|'pointerdown'|'deadline',trustedTableClicks:0,order:[] as string[]};
 Object.defineProperty(window,'__tesseraMenuSchedule',{value:state});
 let armed=false,timer:number|undefined,pending:{id:number;callback:FrameRequestCallback}[]=[];
 const release=(reason:'pointerdown'|'deadline')=>{
  if(pending.length===0)return;
  if(timer!==undefined)window.clearTimeout(timer);
  timer=undefined;state.releasedBy=reason;state.order.push('release:'+reason);const callbacks=pending;pending=[];
  const now=performance.now();for(const entry of callbacks){cancel(entry.id);state.executed++;state.order.push('executed');entry.callback(now);}
 };
 document.addEventListener('keydown',event=>{
  if(event.code!=='F10'||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  state.keyboardEvents++;if(state.keyboardEvents!==fixture.ordinal)return;
  armed=true;
 },true);
 document.addEventListener('keyup',event=>{if(event.code==='F10')armed=false;},true);
 window.requestAnimationFrame=callback=>{
  // Target only the existing Table-opening callback, preserving every other frame normally.
  const source=callback.toString();
  if(!armed||!source.includes('rich-table-controls')||!source.includes('aria-expanded'))return raf(callback);
  const id=raf(()=>{});pending.push({id,callback});state.held++;state.order.push('held');
  timer??=window.setTimeout(()=>release('deadline'),fixture.releaseAfterMs);return id;
 };
 window.cancelAnimationFrame=id=>{if(pending.some(entry=>entry.id===id)){state.cancelled++;state.order.push('cancelled');}pending=pending.filter(entry=>entry.id!==id);cancel(id);};
 const isTableTrigger=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('[data-editor-menu-group="Таблица"] > button');
 document.addEventListener('pointerdown',event=>{if(isTableTrigger(event.target))release('pointerdown');},true);
 document.addEventListener('click',event=>{if(event.isTrusted&&isTableTrigger(event.target))state.trustedTableClicks++;},true);
}
