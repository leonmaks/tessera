import {expect,test,type Page} from '@playwright/test';
import type {EditorReply} from '@tessera-ts/domain';
const read=async(page:Page)=>(await page.request.post('/local/editor',{data:null})).json() as Promise<EditorReply>;
async function send(page:Page,command:unknown){const before=await read(page),response=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:before.snapshot.revision,command}});expect(response.ok()).toBe(true);return response.json() as Promise<EditorReply>;}
const row=(page:Page,id:string)=>page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
async function seed(page:Page,content='Текст блока'){
 await page.goto('/');const day=(await send(page,{kind:'journal.open',date:'2026-10-14'})).focus!;
 const parent=(await send(page,{kind:'block.insert',parent:day,content})).focus!;
 const child=(await send(page,{kind:'block.insert',parent,content:'Вложенный текст'})).focus!;
 await page.goto('/journal/2026-10-14');return{parent,child,day};
}
test('block types preserve text tree hidden times and dates across type switches and reload',async({page})=>{
 const{parent,child}=await seed(page);const b=row(page,parent),type=b.getByLabel('Тип блока',{exact:true});
 await expect(type).toHaveValue('note');const before=(await read(page)).snapshot;
 await type.selectOption('meeting');await expect(type).toHaveValue('meeting');await b.getByRole('button',{name:'Время встречи',exact:true}).click();
 const dialog=b.getByRole('dialog');await dialog.getByLabel('Начало',{exact:true}).fill('10:00');await dialog.getByLabel('Завершение',{exact:true}).fill('10:45');await dialog.getByRole('button',{name:'Готово'}).click();
 await expect(b.getByRole('button',{name:'Время встречи',exact:true})).toHaveText('10:00 — 10:45');
 await type.selectOption('task');await expect(type).toHaveValue('task');await b.getByRole('button',{name:'Даты задачи',exact:true}).click();await dialog.getByLabel('С даты',{exact:true}).fill('2026-10-14');await dialog.getByLabel('По дату',{exact:true}).fill('2026-10-16');await dialog.getByRole('button',{name:'Готово'}).click();
 await type.selectOption('note');await expect(type).toHaveValue('note');await expect(b.getByRole('button',{name:'Время встречи',exact:true})).toHaveCount(0);
 await type.selectOption('meeting');await expect(b.getByRole('button',{name:'Время встречи',exact:true})).toHaveText('10:00 — 10:45');
 await page.reload();await expect(type).toHaveValue('meeting');await type.selectOption('task');await expect(b.getByRole('button',{name:'Даты задачи',exact:true})).toHaveText('14.10.2026 — 16.10.2026');
 const after=(await read(page)).snapshot;expect(after.pages).toEqual(before.pages);expect(after.blocks.find(b=>b.uuid===child)).toEqual(before.blocks.find(b=>b.uuid===child));
 const original=before.blocks.find(b=>b.uuid===parent)!,saved=after.blocks.find(b=>b.uuid===parent)!;for(const key of ['uuid','content','document','parent','page','order']as const)expect(saved[key]).toEqual(original[key]);
 await page.screenshot({path:test.info().outputPath('types-reading.png'),fullPage:true});
});

test('popover keeps invalid or refused values and supports optional bounds retry dismissal and type change',async({page})=>{
 const{parent}=await seed(page);const b=row(page,parent),type=b.getByLabel('Тип блока',{exact:true});await type.selectOption('meeting');await expect(type).toHaveValue('meeting');
 const button=b.getByRole('button',{name:'Время встречи',exact:true});await expect(button).toHaveText('Указать время');await button.click();const dialog=b.getByRole('dialog');
 const before=(await read(page)).snapshot.revision;await dialog.getByLabel('Начало',{exact:true}).fill('11:00');await dialog.getByLabel('Завершение',{exact:true}).fill('10:00');await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog.getByRole('alert')).toContainText('раньше');expect((await read(page)).snapshot.revision).toBe(before);
 await dialog.getByLabel('Завершение',{exact:true}).fill('12:00');let reject=true;
 const height=(await dialog.boundingBox())!.height,viewport=page.viewportSize()!.height;
 await button.evaluate((el,height)=>{el.style.position='fixed';el.style.left='150px';el.style.bottom=`${height+12}px`;},height);
 await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
 await page.route('**/local/editor',async route=>{const data=route.request().postDataJSON();if(reject&&data?.command?.kind==='block.metadata.set'){reject=false;await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'STALE: граф изменился в другой вкладке. Повторите сохранение.'})});}else await route.continue();});
 await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog.getByRole('alert')).toContainText('STALE');await expect(dialog.getByLabel('Начало',{exact:true})).toHaveValue('11:00');
 await expect.poll(async()=>{const box=(await dialog.boundingBox())!;return box.y+box.height;}).toBeLessThanOrEqual(viewport);
 await page.screenshot({path:test.info().outputPath('types-stale-popover.png'),fullPage:true});
 await button.evaluate(el=>el.removeAttribute('style'));await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
 await dialog.getByRole('button',{name:'Готово'}).click();await expect(dialog).not.toBeVisible();await expect(button).toHaveText('11:00 — 12:00');
 await button.click();await dialog.getByLabel('Начало',{exact:true}).fill('');await dialog.getByLabel('Завершение',{exact:true}).press('Escape');await expect(button).toHaveText('… — 12:00');
 const clean=(await read(page)).snapshot.revision;await button.click();await dialog.getByLabel('Начало',{exact:true}).press('Escape');expect((await read(page)).snapshot.revision).toBe(clean);
 await button.click();await dialog.getByLabel('Начало',{exact:true}).fill('09:30');await type.selectOption('task');await expect(type).toHaveValue('task');await type.selectOption('meeting');await expect(button).toHaveText('09:30 — 10:00');
 await button.click();await dialog.getByLabel('Завершение',{exact:true}).fill('12:30');await page.locator('h1').click();await expect(dialog).not.toBeVisible();await expect(button).toHaveText('09:30 — 12:30');
 await button.click();await dialog.getByLabel('Начало',{exact:true}).fill('13:00');await dialog.getByLabel('Завершение',{exact:true}).fill('12:30');await type.selectOption('task');await expect(type).toHaveValue('meeting');await expect(dialog.getByRole('alert')).toContainText('раньше');await dialog.getByLabel('Начало',{exact:true}).fill('09:30');await dialog.getByRole('button',{name:'Готово'}).click();
});

test('metadata controls keep pending text editor identity footer alignment empty typed blocks and narrow popover',async({page})=>{
 const{parent,child}=await seed(page);const b=row(page,parent),surface=b.locator(`[data-block="${parent}"]`);await surface.click();await surface.fill('Последний несохранённый текст');await surface.evaluate(el=>Reflect.set(window,'__typeEditor',el));
 const type=b.getByLabel('Тип блока',{exact:true});await type.selectOption('meeting');await expect(type).toHaveValue('meeting');expect(await surface.evaluate(el=>Reflect.get(window,'__typeEditor')===el)).toBe(true);
 await b.getByRole('button',{name:'Время встречи',exact:true}).click();const dialog=b.getByRole('dialog');await dialog.getByLabel('Начало',{exact:true}).fill('09:00');await dialog.getByRole('button',{name:'Готово'}).click();
 expect((await read(page)).snapshot.blocks.find(b=>b.uuid===parent)?.content).toBe('Последний несохранённый текст');
 const x=(await type.boundingBox())!.x,childX=(await row(page,child).getByLabel('Тип блока',{exact:true}).boundingBox())!.x;expect(childX-x).toBeCloseTo(26,0);
 const empty=(await send(page,{kind:'block.insert',parent:(await read(page)).snapshot.blocks.find(b=>b.uuid===parent)!.page,content:''})).focus!;await page.reload();const e=row(page,empty);await e.locator(`[data-block="${empty}"]`).click();await e.getByLabel('Тип блока',{exact:true}).selectOption('task');await expect(e.getByLabel('Тип блока',{exact:true})).toHaveValue('task');await page.locator('h1').click();await page.reload();await expect(e).toBeVisible();
 await page.setViewportSize({width:320,height:800});await page.evaluate(()=>{document.documentElement.style.zoom='1.1';});await e.getByRole('button',{name:'Даты задачи',exact:true}).click();const box=(await e.getByRole('dialog').boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(321);
 for(const footer of await page.locator('.basic-block-controls').all())for(const item of await footer.locator('.basic-block-timestamps > span').all()){const t=(await item.boundingBox())!,f=(await footer.boundingBox())!;expect(t.x).toBeGreaterThanOrEqual(f.x);expect(t.x+t.width).toBeLessThanOrEqual(f.x+f.width+1);}
 await page.screenshot({path:test.info().outputPath('types-narrow-popover.png'),fullPage:true});
});

test('browser worker persists block types and inactive attributes through OPFS reopen',async({page})=>{
 await page.goto('/');const result=await page.evaluate(async()=>{
  const worker=new Worker('/src/browser-sqlite.worker.ts',{type:'module'}),graphName=`block-types-${crypto.randomUUID()}`;
  const invoke=(payload:Record<string,unknown>)=>new Promise<EditorReply>((resolve,reject)=>{
   const id=crypto.randomUUID(),timeout=setTimeout(()=>reject(new Error('block types worker timeout')),15000);
   const listen=(event:MessageEvent)=>{if(event.data?.id!==id)return;clearTimeout(timeout);worker.removeEventListener('message',listen);if(!event.data.ok)reject(new Error(String(event.data.error)));else resolve(event.data.result as EditorReply);};
   worker.addEventListener('message',listen);worker.postMessage({id,graphName,...payload});
  });
  const read=()=>invoke({query:{name:'workspace.identity',input:{}}});
  const send=async(command:unknown)=>invoke({command:{operationId:crypto.randomUUID(),revision:(await read()).snapshot.revision,command}});
  try{
   const day=(await send({kind:'journal.open',date:'2026-10-14'})).focus!,uuid=(await send({kind:'block.insert',parent:day,content:'OPFS текст'})).focus!;
   await send({kind:'block.insert',parent:uuid,content:'OPFS ребёнок'});
   await send({kind:'block.metadata.set',uuid,patch:{kind:'meeting',meetingStart:'10:00',meetingEnd:'11:00'}});
   await send({kind:'block.metadata.set',uuid,patch:{kind:'task',taskFrom:'2026-10-14',taskTo:'2026-10-16'}});
   await send({kind:'block.metadata.set',uuid,patch:{kind:'note'}});
   const before=await read();await invoke({close:true});const after=await read();return{uuid,before:before.snapshot,after:after.snapshot};
  }finally{await invoke({close:true});worker.terminate();}
 });
 expect(result.after.blocks).toEqual(result.before.blocks);expect(result.after.pages).toEqual(result.before.pages);expect(result.after.revision).toBe(result.before.revision);
 expect(result.after.blocks.find(b=>b.uuid===result.uuid)?.metadata).toEqual({kind:'note',meetingStart:'10:00',meetingEnd:'11:00',taskFrom:'2026-10-14',taskTo:'2026-10-16'});
});
