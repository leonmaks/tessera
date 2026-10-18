/** Only a module cache, never graph state. A failed request may be explicitly retried. */
export function createMeetingTimeLoader<T>(importModule:()=>Promise<T>){
 let pending:Promise<T>|undefined,loaded:T|undefined;
 return {
  peek:()=>loaded,
  load:()=>pending??=(importModule().then(value=>{loaded=value;return value;}).catch((error:unknown)=>{pending=undefined;throw error;})),
 };
}
/** Chromium caches failed module URLs. Retry only this known, same-directory entry. */
export function retryModuleUrl(error:unknown,baseUrl:string,attempt:number):string|undefined {
 if(!(error instanceof TypeError))return;
 const match=error.message.match(/(?:https?|file|tessera):\/\/[^\s"'<>]+/);if(!match)return;
 try{
  const base=new URL('.',baseUrl),url=new URL(match[0]);
  if(url.origin!==base.origin||url.protocol!==base.protocol||new URL('.',url).href!==base.href||!/^meeting-time-picker(?:-[\w-]+)?\.(?:tsx|js)$/.test(url.pathname.split('/').at(-1)??''))return;
  url.searchParams.set('tessera-retry',String(attempt));return url.href;
 }catch{return;}
}
let retryUrl:string|undefined,attempt=0;
async function importPicker():Promise<typeof import('./meeting-time-picker.js')>{
 try{
  if(!retryUrl)return await import('./meeting-time-picker.js');
  const module:unknown=await import(/* @vite-ignore */ retryUrl);
  if(!module||typeof module!=='object'||!('MeetingTimePicker' in module)||typeof module.MeetingTimePicker!=='function')throw new Error('Invalid time picker module');
  return module as typeof import('./meeting-time-picker.js');
 }catch(error:unknown){retryUrl=retryModuleUrl(error,import.meta.url,++attempt);throw error;}
}
export const meetingTimeLoader=createMeetingTimeLoader(importPicker);
