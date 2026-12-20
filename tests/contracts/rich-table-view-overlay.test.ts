import {it,expect} from 'vitest';
import {expect as browserExpect} from '@playwright/test';
import {createRichTable} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd} from '../support/project-journal-ui.js';
import {RichTableViewPreferences} from '../../apps/web/src/rich-table-view-preferences.js';
import {sortRichTable} from '@tessera-ts/domain';

it('TVP09 independent pane forms keep their own target and release observers and listeners on unmount',async()=>{
 const env=await openProjectJournalBdd();
 try{const {page}=env;await env.driver.go('/');await page.evaluate(async()=>{
  const resources=performance.getEntriesByType('resource').map(entry=>entry.name),reactPath=resources.find(url=>/\/react\.js\?/.test(url)),domPath=resources.find(url=>/\/react-dom_client\.js\?/.test(url)),overlayPath=new URL('/src/rich-table-view-overlay.tsx',location.href).href;
  if(!reactPath||!domPath)throw Error('The real app React modules must be loaded before mounting the fixture');
  // Keep browser imports outside Vitest's server-side import transform.
  const load=new Function('url','return import(url)') as (url:string)=>Promise<unknown>;
  const reactModule=await load(reactPath) as typeof import('react')&{default?:typeof import('react')},domModule=await load(domPath) as typeof import('react-dom/client')&{default?:typeof import('react-dom/client')};
  const React=reactModule.default??reactModule,ReactDOM=domModule.default??domModule,{TableViewOverlay}=await load(overlayPath) as typeof import('../../apps/web/src/rich-table-view-overlay.js');
  const roots:ReturnType<typeof ReactDOM.createRoot>[]=[],panes:HTMLElement[]=[];
  const listeners=new Map<EventTarget,Map<EventListenerOrEventListenerObject,Set<string>>>(),add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener=function(type,callback,options){if(callback&&(this===window||this===document||this===window.visualViewport)&&['pointermove','selectionchange','scroll','resize','tessera:table-view-open','tessera:table-focus-controls'].includes(type)){let map=listeners.get(this);if(!map)listeners.set(this,map=new Map());let events=map.get(callback);if(!events)map.set(callback,events=new Set());events.add(type);}return add.call(this,type,callback,options);};
  EventTarget.prototype.removeEventListener=function(type,callback,options){if(callback)listeners.get(this)?.get(callback)?.delete(type);return remove.call(this,type,callback,options);};
  const NativeResize=window.ResizeObserver,NativeMutation=window.MutationObserver,observers=new Set<object>();
  window.ResizeObserver=class extends NativeResize{constructor(callback:ResizeObserverCallback){super(callback);observers.add(this);}override disconnect(){observers.delete(this);super.disconnect();}};
  window.MutationObserver=class extends NativeMutation{constructor(callback:MutationCallback){super(callback);observers.add(this);}override disconnect(){observers.delete(this);super.disconnect();}};
  for(let i=0;i<2;i++){const pane=document.createElement('main');pane.dataset.fixturePane=String(i);pane.style.cssText=`position:fixed;left:${i*620}px;top:100px;width:600px;height:600px;z-index:999;background:white;overflow:auto`;const host=document.createElement('div');host.style.paddingTop='80px';host.innerHTML='<table data-rich-table-index="0" style="width:500px;height:450px"><tbody><tr><td>Fixture table</td></tr></tbody></table>';const mount=document.createElement('div');pane.append(host,mount);document.body.append(pane);panes.push(pane);const root=ReactDOM.createRoot(mount);roots.push(root);root.render(React.createElement(TableViewOverlay,{status:'Fixture status',sessionIdentity:'session',currentSession:()=>true,block:`fixture-${i}`,index:0,ordinal:1,host:()=>host,editor:{current:null},active:true,empty:false,onReveal:()=>{},children:React.createElement('button',null,`Pane ${i}`)}));}
  Reflect.set(window,'__disposeOverlayFixture',async()=>{for(const root of roots)root.unmount();await new Promise<void>(done=>requestAnimationFrame(()=>done()));for(const pane of panes)pane.remove();EventTarget.prototype.addEventListener=add;EventTarget.prototype.removeEventListener=remove;window.ResizeObserver=NativeResize;window.MutationObserver=NativeMutation;return{observers:observers.size,listeners:Array.from(listeners.values()).reduce((sum,map)=>sum+Array.from(map.values()).reduce((n,events)=>n+events.size,0),0)};});
 });
 const panes=page.locator('[data-fixture-pane]'),dialog=(i:number)=>page.locator(`[data-table-owner-block="fixture-${i}"]`).getByRole('dialog');await panes.nth(0).locator('[data-table-view-trigger]').click();await browserExpect(dialog(0)).toBeVisible();await panes.nth(1).locator('[data-table-view-trigger]').click();await browserExpect(dialog(1)).toBeVisible();await browserExpect(dialog(0)).toBeVisible();
 expect(await page.evaluate(async()=>{const dispose:unknown=Reflect.get(window,'__disposeOverlayFixture');if(typeof dispose!=='function')throw Error('Missing fixture cleanup');return await dispose();})).toEqual({observers:0,listeners:0});
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);

it('TVP11 session identities distinguish replacement while retaining known local and Undo continuity',async()=>{
 const data=new Map<string,string>(),storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
 const store=new RichTableViewPreferences('graph','block',storage),base=createRichTable({rows:3,columns:2,headers:'top'}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph' as const,content:[{type:'text' as const,text:c?'value':['Key','b','a'][r]!}]}]}))}))};
 expect(store.sessionIdentity(1)).toBeUndefined();await store.load(1,table);const original=store.sessionIdentity(1);expect(typeof original).toBe('string');
 await store.set(1,table,{...store.read(1),pinTop:true},table);expect(store.sessionIdentity(1)).toBe(original);
 const sorted=sortRichTable(table,0,'text','asc').table;await store.local(1,sorted,[0,2,1],[0,1]);await store.acknowledge(1,sorted,false);expect(store.sessionIdentity(1)).toBe(original);
 await store.local(1,table,[0,2,1],[0,1]);await store.acknowledge(1,table,false);expect(store.sessionIdentity(1)).toBe(original);
 await store.foreign(1,createRichTable({rows:4,columns:2,headers:'top'}));const replaced=store.sessionIdentity(1);expect(replaced).not.toBe(original);
 store.readdress([undefined,undefined]);expect(store.sessionIdentity(1)).toBeUndefined();await store.load(1,table);expect(store.sessionIdentity(1)).not.toBe(replaced);
 for(const value of data.values()){expect(value).not.toContain('sessionIdentity');expect(value).not.toContain('lineage');}
});

it('TVP11 a still-mounted stale preference action cannot alter a replacement session',async()=>{
 const env=await openProjectJournalBdd();
 try{const {page}=env;await env.driver.go('/');await page.evaluate(async({table,replacement})=>{
  const resources=performance.getEntriesByType('resource').map(entry=>entry.name),reactPath=resources.find(url=>/\/react\.js\?/.test(url)),domPath=resources.find(url=>/\/react-dom_client\.js\?/.test(url));if(!reactPath||!domPath)throw Error('Missing application modules');
  const load=new Function('url','return import(url)') as (url:string)=>Promise<unknown>,reactModule=await load(reactPath) as typeof import('react')&{default?:typeof import('react')},domModule=await load(domPath) as typeof import('react-dom/client')&{default?:typeof import('react-dom/client')};
  const React=reactModule.default??reactModule,ReactDOM=domModule.default??domModule,{useRichTableViews}=await load(new URL('/src/rich-table-view-controls.tsx',location.href).href) as typeof import('../../apps/web/src/rich-table-view-controls.js');
  const pane=document.createElement('main');pane.style.cssText='position:fixed;inset:100px 20px 20px 340px;z-index:999;background:white;overflow:auto';const host=document.createElement('div');host.dataset.testid='block-row';host.dataset.uuid='stale-fixture';host.innerHTML='<div data-rich-table-index="1" class="tableWrapper" style="height:450px;width:500px"><table><tbody><tr><td>Fixture</td></tr></tbody></table></div>';const mount=document.createElement('div');pane.append(host,mount);document.body.append(pane);const root=ReactDOM.createRoot(mount),doc={type:'doc' as const,schema:1 as const,content:[{type:'paragraph' as const,content:[]},table]};
  function Fixture(){const editor=React.useRef<import('@tessera-ts/editor-ui').RichEditorInstance|null>(null),hostRef=React.useRef(host),controls=useRichTableViews('fixture','stale-fixture',doc,doc,false,editor,async()=>true,hostRef);Reflect.set(window,'__staleOverlayRace',()=>{const button=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-table-owner-block="stale-fixture"] [role="dialog"] button')).find(button=>button.textContent==='\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c \u0444\u0438\u043b\u044c\u0442\u0440\u044b');if(!button)throw Error('Missing captured action');let calls=0;const original=controls.store.set.bind(controls.store);controls.store.set=(...args:Parameters<typeof original>)=>{calls++;return original(...args);};void controls.store.foreign(1,replacement);const connected=button.isConnected;button.click();return{connected,calls,filters:controls.store.read(1).filters};});return React.createElement(React.Fragment,null,...controls.panels);}
  root.render(React.createElement(Fixture));Reflect.set(window,'__disposeStaleOverlay',()=>{root.unmount();pane.remove();});
 },{table:createRichTable({rows:3,columns:2,headers:'top'}),replacement:createRichTable({rows:4,columns:2,headers:'top'})});
 const panel=page.locator('[data-table-owner-block="stale-fixture"]');await page.locator('[data-uuid="stale-fixture"] .tableWrapper').hover();await panel.locator('[data-table-view-trigger]').click();await panel.locator('nav button').nth(1).click();await panel.locator('fieldset input').first().fill('STALE ACTION');
 expect(await page.evaluate(()=>{const race:unknown=Reflect.get(window,'__staleOverlayRace');if(typeof race!=='function')throw Error('Missing race');return race();})).toEqual({connected:true,calls:0,filters:[]});
 await page.evaluate(()=>{const dispose:unknown=Reflect.get(window,'__disposeStaleOverlay');if(typeof dispose==='function')dispose();});
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
it('TVP01 TVP03 TVP10 opening and closing view controls cannot settle a block or advance graph history',async()=>{
 const env=await openProjectJournalBdd();
 try{const{page,driver:d}=env;const root=(await d.legacy({kind:'page.create',title:'Overlay authority'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Intro'}]},createRichTable({rows:3,columns:3,headers:'both'}),{type:'paragraph',content:[]}]}});await d.go(`/pages/${root}`);
  const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('[contenteditable=true].rich-block');await editor.locator('td p').first().click();const before=await d.snapshot(),identity=await editor.evaluate(el=>{Reflect.set(window,'__overlayContractEditor',el);return true;});expect(identity).toBe(true);
  const commands:unknown[]=[];await page.route('**/local/editor',async route=>{const payload:unknown=route.request().postDataJSON();if(payload&&typeof payload==='object'&&'command'in payload)commands.push(payload.command);await route.fallback();});
  const trigger=page.locator(`[data-table-owner-block="${id}"]`).getByRole('button',{name:'Вид таблицы 1',exact:true});await browserExpect(trigger).toBeVisible({timeout:5000});await trigger.click();const panel=page.getByRole('dialog',{name:/^(Вид|Настройки) таблицы 1$/});await browserExpect(panel).toBeVisible();await panel.getByRole('button',{name:'Фильтры',exact:true}).click();await panel.getByLabel('Значение фильтра 1',{exact:true}).fill('not applied');await page.keyboard.press('Escape');await browserExpect(panel).toHaveCount(0);expect(await d.snapshot()).toEqual(before);expect(await editor.evaluate(el=>Reflect.get(window,'__overlayContractEditor')===el)).toBe(true);expect(commands).toEqual([]);
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
