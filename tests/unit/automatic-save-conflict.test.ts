import {it,expect} from 'vitest';
import {expect as browserExpect} from '@playwright/test';
import {parseRichDocument,richTableCellText} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd,holdRequest} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';

it('CEM06 autosave queued behind STALE preserves foreign authority and recovery until explicit Retry',async()=>{
 const env=await openProjectJournalBdd();
 try{
  const{page,driver:d}=env;
  await page.addInitScript(()=>{
   const nativeSet=window.setTimeout.bind(window),nativeClear=window.clearTimeout.bind(window),pending=new Map<number,()=>void>();
   window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>{
    if(delay!==700||typeof handler!=='function')return nativeSet(handler,delay,...args);
    const handle=nativeSet(()=>{pending.delete(handle);handler(...args);},30000);
    pending.set(handle,()=>{nativeClear(handle);pending.delete(handle);handler(...args);});return handle;
   })as typeof window.setTimeout;
   window.clearTimeout=handle=>{if(typeof handle==='number')pending.delete(handle);nativeClear(handle);};
   Reflect.set(window,'__fireControlledAutosave',()=>{const callbacks=[...pending.values()];callbacks.forEach(fire=>fire());return callbacks.length;});
  });
  const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
  await d.go('/');const root=(await d.legacy({kind:'page.create',title:'Queued autosave conflict'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[paragraph('Intro'),{type:'table',content:['2','1'].map(text=>({type:'tableRow',content:[{type:'tableCell',content:[paragraph(text)]}]}))},paragraph('Tail')]}});
  await d.go(`/pages/${root}`);const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('[contenteditable=true].rich-block'),panel=page.locator(`[data-table-owner-block="${id}"]`);await page.locator(`[data-testid=block-row][data-uuid="${id}"] table`).first().hover({position:{x:5,y:5}});await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');
  const attempts:unknown[]=[];await page.route('**/local/editor',async route=>{const payload:unknown=route.request().postDataJSON();if(payload&&typeof payload==='object'&&'command'in payload&&payload.command&&typeof payload.command==='object'&&'kind'in payload.command&&payload.command.kind==='block.content.set'&&'uuid'in payload.command&&payload.command.uuid===id)attempts.push(payload);await route.fallback();});
  const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set'&&Reflect.get(p.command,'uuid')===id);
  try{
   await panel.getByRole('button',{name:'Сортировать по возрастанию',exact:true}).click();await browserExpect(editor.locator('td p')).toHaveText(['1','2']);await editor.press('Control+Enter');await browserExpect.poll(hold.entered).toBe(true);
   expect(await page.evaluate(()=>{const fire:unknown=Reflect.get(window,'__fireControlledAutosave');if(typeof fire!=='function')throw Error('Controlled timer missing');return fire();})).toBe(1);
   await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[paragraph('Foreign canonical table change')]}});const foreign=await d.snapshot();hold.release();
   // The controlled700ms callback has already run; settle its queued network work, not another timer.
   await page.waitForLoadState('networkidle');expect(await d.snapshot()).toEqual(foreign);expect(attempts).toHaveLength(1);
   await browserExpect(page.getByRole('alert').filter({hasText:/STALE|измен|устар|конфликт/i})).toBeVisible();await browserExpect(editor.locator('td p')).toHaveText(['1','2']);
   await page.getByRole('button',{name:'Повторить сохранение',exact:true}).click();await awaitSaved(page);const saved=await d.snapshot(),doc=parseRichDocument(saved.blocks.find(block=>block.uuid===id)?.document),table=doc.content.find(node=>node.type==='table');
   expect(saved.revision).toBe(foreign.revision+1);expect(table?.type==='table'?table.content.map(row=>richTableCellText(row.content[0])):[]).toEqual(['1','2']);expect(JSON.stringify(doc)).not.toContain('Foreign canonical table change');
  }finally{await hold.dispose();}
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
