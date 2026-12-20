import{it,expect}from'vitest';
import{expect as browserExpect}from'@playwright/test';
import{readFileSync}from'node:fs';
import{z}from'zod';
import{createRichTable}from'@tessera-ts/domain';
import{openProjectJournalBdd,closeProjectJournalBdd,holdRequest,unavailableProjects}from'../support/project-journal-ui.js';
import{awaitSaved}from'../support/save-state.js';
const fixture=z.strictObject({values:z.array(z.string()).length(3),filter:z.strictObject({column:z.literal(1),mode:z.literal('number'),operator:z.literal('gt'),value:z.literal('1')}),matched:z.literal(2),total:z.literal(3)}).parse(JSON.parse(readFileSync('tests/fixtures/editor/rts216-identity-restoration.json','utf8')));
async function scenario(unsupported:boolean){
 const env=await openProjectJournalBdd();let hold:Awaited<ReturnType<typeof holdRequest>>|undefined;
 try{
  const{page,driver:d}=env,root=(await d.legacy({kind:'page.create',title:'RTS216 identity restoration'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!,table=createRichTable({rows:4,columns:3,headers:'both'}),document={type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Intro'}]},{...table,content:table.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:r===0?['Name','Value','Note'][c]!:c===1?fixture.values[r-1]!:`row${r}column${c}`}]}]}))}))},{type:'paragraph',content:[{type:'text',text:'Tail'}]}]};
  await d.legacy({kind:'block.content.set',uuid:id,document});const before=await d.snapshot();
  if(unsupported)await unavailableProjects(page);else hold=await holdRequest(page,raw=>raw.kind==='query'&&raw.name==='workspace.identity');
  await d.go(`/pages/${root}`);const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
  if(hold){
   await browserExpect.poll(hold.entered).toBe(true);
   await browserExpect(page.locator('.workspace-main')).toHaveAttribute('data-revision',String(before.revision));
   await browserExpect(page.locator('main')).toContainText('Загрузка…');
   await browserExpect(host).toHaveCount(0);await browserExpect(page.locator('[data-rich-table-view-controls]')).toHaveCount(0);
   hold.release();await hold.dispose();hold=undefined;
  }
  await awaitSaved(page);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('.rich-block[contenteditable=true]');await browserExpect(editor.locator(':scope > p').last()).toHaveText('Tail');const panel=page.locator(`[data-table-owner-block="${id}"]`);await page.locator(`[data-testid=block-row][data-uuid="${id}"] table`).first().hover({position:{x:5,y:5}});await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');
  await panel.getByRole('button',{name:'Фильтры',exact:true}).click();await panel.getByLabel('Столбец фильтра 1',{exact:true}).selectOption({value:String(fixture.filter.column)});await panel.getByLabel('Тип фильтра 1',{exact:true}).selectOption(fixture.filter.mode);await panel.getByLabel('Условие фильтра 1',{exact:true}).selectOption(fixture.filter.operator);await panel.getByLabel('Значение фильтра 1',{exact:true}).fill(fixture.filter.value);await panel.getByRole('button',{name:'Применить фильтры',exact:true}).click();await browserExpect(editor.locator('tr:visible')).toHaveCount(3);
  await editor.press('Control+Enter');await awaitSaved(page);expect(await d.snapshot()).toEqual(before);
  if(unsupported){await browserExpect(panel.getByRole('log')).toContainText('только в этой сессии');if(!await panel.getByRole('dialog').count()){await host.locator('table').hover();await panel.locator('[data-table-view-trigger]').press('Enter');}await panel.getByRole('button',{name:'Фильтры',exact:true}).click();await panel.getByRole('button',{name:'Очистить фильтры',exact:true}).click();await browserExpect(host.locator('tr:visible')).toHaveCount(4);expect(await d.snapshot()).toEqual(before);return;}
  await page.reload();await awaitSaved(page);const restored=page.locator(`[data-table-owner-block="${id}"]`);await host.locator('table').hover();await restored.locator('[data-table-view-trigger]').press('Enter');await restored.getByRole('button',{name:'Фильтры',exact:true}).click();
  for(const[label,value]of[['Столбец фильтра 1','1'],['Тип фильтра 1','number'],['Условие фильтра 1','gt'],['Значение фильтра 1','1']] as const)await browserExpect(restored.getByLabel(label,{exact:true})).toHaveValue(value);
  await browserExpect(host.locator('tr:visible')).toHaveCount(3);await browserExpect(restored.getByRole('log')).toContainText('2 из 3');expect(await d.snapshot()).toEqual(before);
 }finally{if(hold)await hold.dispose();await env.close();await closeProjectJournalBdd();}
}
it('RTS216-ID delayed identity does not expose unscoped filter controls and retains the saved predicate',()=>scenario(false),60000);
it('RTS216-LEGACY unsupported identity retains usable session-only filtering without graph writes',()=>scenario(true),60000);
