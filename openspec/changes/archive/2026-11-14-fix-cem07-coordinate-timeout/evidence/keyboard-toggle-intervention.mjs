export function installKeyboardIntervention(){
 const raf=window.requestAnimationFrame.bind(window);let ordinal=0,pending;
 window.__cem07Intervention=[];
 const record=(event,extra={})=>window.__cem07Intervention.push({at:performance.now(),event,...extra});
 window.requestAnimationFrame=callback=>{
  const source=callback.toString();
  if(source.includes('rich-table-controls')&&source.includes('aria-expanded')){
   ordinal++;record('keyboard-open-scheduled',{ordinal,source});
   if(ordinal===2){pending=callback;return raf(()=>{});}
  }
  return raf(callback);
 };
 document.addEventListener('pointerdown',event=>{
  const trigger=event.target instanceof Element?event.target.closest('[data-editor-menu-group="Таблица"] > button'):null;
  if(!pending||!trigger)return;
  record('helper-pointerdown-before-keyboard',{expanded:trigger.getAttribute('aria-expanded')});
  const callback=pending;pending=undefined;callback(performance.now());
  record('keyboard-callback-executed',{expanded:trigger.getAttribute('aria-expanded')});
 },true);
 document.addEventListener('click',event=>{
  const trigger=event.target instanceof Element?event.target.closest('[data-editor-menu-group="Таблица"] > button'):null;
  if(trigger)queueMicrotask(()=>record('table-trigger-click-completed',{expanded:trigger.getAttribute('aria-expanded'),open:document.querySelector('[data-editor-menu-group="Таблица"] > .editor-menu-popover')?.matches(':popover-open')}));
 },true);
}
