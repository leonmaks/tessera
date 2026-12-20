import {test,expect,type Page} from '@playwright/test';
import {createRichTable} from '@tessera-ts/domain';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';
const p=(text:string)=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
async function seed(page:Page,{rows=20,leading=0,surface='page',editing=true,tables=1,empty=false}:{rows?:number;leading?:number;surface?:'page'|'journal'|'event';editing?:boolean;tables?:number;empty?:boolean}={}){
 const d=new ProjectJournalDriver(page);await d.go('/');let id:string,path:string;
 if(surface==='event'){const e=await d.capture('note');id=e.body;path=`/events/${e.uuid}`;}else{const root=(await d.legacy(surface==='journal'?{kind:'journal.open',date:'2042-06-15'}:{kind:'page.create',title:`Panel space ${Date.now()}`})).focus!;id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;path=surface==='journal'?'/journal/2042-06-15':`/pages/${root}`;}
 const base=createRichTable({rows:empty?1:rows,columns:empty?1:3,headers:'both'}),table=empty?base:{...base,content:base.content.map((r,ri)=>({...r,content:r.content.map((c,ci)=>({...c,content:[p(ri===0?`Head${ci}`:ci===0?(ri===1?'b':ri===2?'a':`Row${ri}`):String(ri))]}))}))};
 const index=empty?0:leading+1;await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:empty?[table]:[...Array.from({length:leading},(_,i)=>p(`Leading ${i}`)),p('Intro'),table,...(tables>1?[p('Between'),createRichTable({rows:3,columns:2,headers:'both'})]:[]),p('Tail'),...Array.from({length:20},(_,i)=>p(`Following ${i}`))]}});await d.go(path);
 const sidebar=page.getByRole('button',{name:'Показать/скрыть левый сайдбар',exact:true});if((page.viewportSize()?.width??1280)<=360&&await sidebar.getAttribute('aria-expanded')==='true'){await sidebar.click();await expect(sidebar).toHaveAttribute('aria-expanded','false');}
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);if(editing)await host.locator('.rich-readonly > p, .rich-readonly td p, .rich-readonly th p').first().click();else if(surface==='journal'&&!empty)await host.locator('.basic-text-disclosure > summary').click();
 const editor=host.locator('.rich-block[contenteditable=true]'),tableDOM=host.locator('table').first(),wrapper=host.locator('.tableWrapper').first(),owned=page.locator(`[data-table-owner-block="${id}"][data-table-owner-index="${index}"]`),trigger=owned.locator('[data-table-view-trigger]'),panel=owned.getByRole('dialog');
 if(editing)await tableDOM.locator('tr').nth(empty?0:1).locator('td,th').last().click();if(!empty)await tableDOM.hover({position:{x:5,y:5}});await expect(trigger).toBeVisible();return{d,id,path,index,host,editor,table:tableDOM,wrapper,owned,trigger,panel};
}
async function rect(locator:ReturnType<Page['locator']>){const r=await locator.boundingBox();expect(r).not.toBeNull();return r!;}
async function frames(page:Page){await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));}
const space=(s:Awaited<ReturnType<typeof seed>>)=>s.wrapper.evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue('--rich-table-space'))||0);

test('TVH01 form remains useful through150 frames and2500ms',async({page})=>{
 const s=await seed(page),before=await s.d.snapshot();await s.trigger.click();await frames(page);
 const samples=await s.panel.evaluate(async form=>{const a:{h:number;b:number}[]=[],start=performance.now();while(a.length<150||performance.now()-start<2500){await new Promise<void>(r=>requestAnimationFrame(()=>r()));a.push({h:form.getBoundingClientRect().height,b:form.querySelector('.rich-table-view-dialog-body')!.getBoundingClientRect().height});}return a;});
 const heights=samples.map(v=>v.h);expect(Math.max(...heights)-Math.min(...heights)).toBeLessThanOrEqual(1);expect(Math.min(...samples.map(v=>v.b))).toBeGreaterThanOrEqual(120);expect(await s.d.snapshot()).toEqual(before);
});
test('TVH02 full window space above the pane needs no reserve',async({page})=>{const s=await seed(page,{leading:8}),before=await rect(s.table),graph=await s.d.snapshot();await s.trigger.click();await frames(page);expect(await space(s)).toBe(0);const r=await rect(s.panel);expect(Math.abs(r.y+r.height+8-before.y)).toBeLessThanOrEqual(1);expect(await rect(s.table)).toEqual(before);expect(await s.d.snapshot()).toEqual(graph);});
test('TVH02 panel can occupy window space above its owner pane',async({page})=>{const s=await seed(page);await s.table.evaluate(el=>{el.closest<HTMLElement>('main')!.style.marginTop='200px';});await frames(page);await s.table.hover({position:{x:5,y:5}});const before=await rect(s.table),paneTop=await s.table.evaluate(el=>el.closest('main')!.getBoundingClientRect().top);await s.trigger.click();await frames(page);expect(await space(s)).toBe(0);expect((await rect(s.panel)).y).toBeLessThan(paneTop);expect(await rect(s.table)).toEqual(before);});
test('TVH03 exactly missing space keeps the table below the panel',async({page})=>{const s=await seed(page),before=await rect(s.table),graph=await s.d.snapshot();await s.trigger.click();await frames(page);const r=await rect(s.panel),t=await rect(s.table),amount=await space(s);expect(amount).toBeGreaterThan(0);expect(Math.abs(t.y-before.y-amount)).toBeLessThanOrEqual(1);expect(Math.abs(t.y-r.y-r.height-8)).toBeLessThanOrEqual(1);expect(t.height).toBe(before.height);expect(t.width).toBe(before.width);expect(await s.d.snapshot()).toEqual(graph);});
test('TVH04 twenty close cycles completely restore layout and identity',async({page})=>{const s=await seed(page,{rows:3}),before=await rect(s.table),graph=await s.d.snapshot();await s.table.evaluate(el=>Reflect.set(window,'__spaceOriginalTable',el));for(let i=0;i<20;i++){await s.table.hover({position:{x:5,y:5}});await s.trigger.click();await frames(page);await s.panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true}).click();await frames(page);expect(await space(s)).toBe(0);const after=await rect(s.table);expect(Math.abs(after.y-before.y)).toBeLessThanOrEqual(1);}expect(await s.table.evaluate(el=>el===Reflect.get(window,'__spaceOriginalTable'))).toBe(true);expect(await s.d.snapshot()).toEqual(graph);});
test('TVH05 long filters and errors keep the body useful and draft intact',async({page})=>{const s=await seed(page,{rows:3});await s.trigger.click();await s.panel.getByRole('button',{name:'Фильтры',exact:true}).click();for(let i=1;i<10;i++)await s.panel.getByRole('button',{name:'Добавить условие',exact:true}).click();await s.panel.getByLabel('Тип фильтра 1',{exact:true}).selectOption('number');await s.panel.getByLabel('Значение фильтра 1',{exact:true}).fill('invalid');await s.panel.getByRole('button',{name:'Применить фильтры',exact:true}).click();await expect(s.panel.getByRole('alert')).toBeVisible();await page.waitForTimeout(2600);expect((await rect(s.panel.locator('.rich-table-view-dialog-body'))).height).toBeGreaterThanOrEqual(120);await expect(s.panel.getByLabel('Значение фильтра 1',{exact:true})).toHaveValue('invalid');await s.panel.getByRole('button',{name:'Применить фильтры',exact:true}).scrollIntoViewIfNeeded();await expect(s.panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true})).toBeInViewport();});
test('TVH06 replacement and route exit release all space',async({page})=>{const s=await seed(page,{rows:3});await s.trigger.click();await frames(page);expect(await space(s)).toBeGreaterThan(0);await s.d.legacy({kind:'block.content.set',uuid:s.id,document:{type:'doc',schema:1,content:[p('Replacement')]}});await expect(s.panel).toHaveCount(0);await expect(page.locator('style[data-table-space]')).toHaveCount(0);await s.d.go('/');await expect(page.locator('style[data-table-space]')).toHaveCount(0);});
test('TVH07 explicit table switch owns only one reserve per pane',async({page})=>{const s=await seed(page,{rows:3,tables:2});await s.trigger.click();await s.panel.getByRole('button',{name:'Фильтры',exact:true}).click();await s.panel.getByLabel('Значение фильтра 1',{exact:true}).fill('table A');const second=s.host.locator('table').nth(1);await second.hover({position:{x:5,y:5}});await page.locator(`[data-table-owner-block="${s.id}"] [data-table-view-trigger]`).click();await expect(page.getByRole('dialog')).toHaveCount(1);expect(await space(s)).toBe(0);await s.table.hover({position:{x:5,y:5}});await s.trigger.click();await s.panel.getByRole('button',{name:'Фильтры',exact:true}).click();await expect(s.panel.getByLabel('Значение фильтра 1',{exact:true})).toHaveValue('table A');});
test('TVH08 closing after manual scroll keeps current context',async({page})=>{const s=await seed(page,{rows:40}),graph=await s.d.snapshot();await s.trigger.click();await frames(page);await s.table.evaluate(el=>{el.closest('main')!.scrollTop+=60;});await frames(page);await page.keyboard.press('Escape');await frames(page);expect(await space(s)).toBe(0);await expect(s.table).toBeInViewport();expect(await s.d.snapshot()).toEqual(graph);});
test('TVH09 pinned viewport and typing survive sort and saved Undo',async({page})=>{const s=await seed(page,{rows:3});await s.editor.locator('tr').nth(1).locator('td').first().locator('p').fill('typed');await s.trigger.click();await s.panel.getByRole('button',{name:'Закрепление',exact:true}).click();await s.panel.getByRole('button',{name:'Закрепить шапку сверху',exact:true}).click();const h=await s.wrapper.evaluate(el=>({h:el.clientHeight,w:el.clientWidth}));await s.panel.getByRole('button',{name:'Сортировка',exact:true}).click();await s.panel.getByRole('button',{name:'Сортировать по возрастанию',exact:true}).click();await s.editor.press('Control+Enter');await awaitSaved(page);const block=s.host.getByRole('button',{name:'Действия блока',exact:true});await block.press('Control+z');await awaitSaved(page);expect((await s.d.snapshot()).blocks.find(b=>b.uuid===s.id)?.content).toContain('typed');expect(await s.wrapper.evaluate(el=>({h:el.clientHeight,w:el.clientWidth}))).toEqual(h);});
test('TVH10 empty table and canonical document exclude transient presentation',async({page})=>{const s=await seed(page,{empty:true}),graph=await s.d.snapshot();await s.trigger.click();await frames(page);expect(await s.d.snapshot()).toEqual(graph);expect(await s.table.evaluate(el=>el.outerHTML)).not.toContain('rich-table-space');await page.keyboard.press('Escape');await page.reload();await expect(s.panel).toHaveCount(0);await expect(s.host.locator('table')).toHaveCount(1);expect(await s.d.snapshot()).toEqual(graph);});
for(const surface of ['page','journal','event'] as const)for(const editing of [false,true])for(const width of [360,1280])for(const zoom of [.5,1,2])test(`TVH11 ${surface} ${editing?'editor':'reader'} width${width} zoom${zoom}`,async({page})=>{await page.setViewportSize({width,height:900});const s=await seed(page,{rows:3,surface,editing});await page.evaluate(z=>{document.documentElement.style.zoom=String(z);},zoom);await s.table.scrollIntoViewIfNeeded();await s.table.hover({position:{x:5,y:5}});const before=await rect(s.table),graph=await s.d.snapshot();await s.trigger.click();await frames(page);const r=await rect(s.panel);expect(r.x).toBeGreaterThanOrEqual(-1);expect(r.x+r.width).toBeLessThanOrEqual(width+1);await expect(s.panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true})).toBeInViewport();await page.keyboard.press('Escape');await frames(page);expect(Math.abs((await rect(s.table)).y-before.y)).toBeLessThanOrEqual(1);expect(await s.d.snapshot()).toEqual(graph);});
test('TVH12 tiny window gives sequential access to a useful form and the table',async({page})=>{
 const s=await seed(page,{rows:3});await page.setViewportSize({width:360,height:190});await s.table.scrollIntoViewIfNeeded();await s.table.hover({position:{x:5,y:5}});
 const before=await s.d.snapshot();
 await s.trigger.click();await frames(page);
 const close=s.panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true});
 await expect(close).toBeInViewport();
 const height=(await rect(s.panel)).height;
 expect((await rect(s.panel.locator('.rich-table-view-dialog-body'))).height).toBeGreaterThanOrEqual(120);
 await expect(close).toBeFocused();
 const {point,delta}=await s.table.evaluate(el=>{
  const pane=el.closest('main')!,bounds=pane.getBoundingClientRect();
  for(let y=Math.min(innerHeight,bounds.bottom)-2;y>Math.max(0,bounds.top);y-=4){
   for(let x=Math.min(innerWidth,bounds.right)-2;x>Math.max(0,bounds.left);x-=4){
    if(document.elementFromPoint(x,y)?.closest('main')===pane){
     const close=Array.from(document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')).find(button=>button.getAttribute('aria-label')==='Закрыть вид таблицы')!;
     return{point:{x,y},delta:Math.max(close.getBoundingClientRect().bottom+9,el.getBoundingClientRect().top-bounds.top-8)};
    }
   }
  }
  throw Error('The workspace has no exposed pane area for scrolling');
 });
 await page.mouse.move(point.x,point.y);
 await page.mouse.wheel(0,delta);
 await expect(s.table).toBeInViewport({ratio:.5});
 await expect(s.panel).toHaveCount(1);
 expect(Math.abs((await rect(s.panel)).height-height)).toBeLessThanOrEqual(1);
 await expect.poll(()=>s.owned.evaluate(el=>el.contains(document.activeElement))).toBe(true);
 await page.mouse.move(point.x,point.y);
 await page.mouse.wheel(0,-delta);
 await expect(close).toBeInViewport();
 await page.mouse.move(point.x,point.y);
 await page.mouse.wheel(0,delta);
 await expect(s.table).toBeInViewport({ratio:.5});
 await expect.poll(()=>s.owned.evaluate(el=>el.contains(document.activeElement))).toBe(true);
 await page.keyboard.press('Escape');await frames(page);
 await expect(s.panel).toHaveCount(0);
 expect(await space(s)).toBe(0);
 await expect(s.table).toBeInViewport();
 expect(await s.d.snapshot()).toEqual(before);
});
test('TVH12 collapsing the owning journal block releases the compact workspace',async({page})=>{
 const s=await seed(page,{rows:3,surface:'journal',editing:false});
 await page.setViewportSize({width:360,height:190});
 await s.table.scrollIntoViewIfNeeded();
 await s.table.hover({position:{x:5,y:5}});
 await s.trigger.click();
 await expect(s.panel.getByRole('button',{name:'Закрыть вид таблицы',exact:true})).toBeInViewport();
 const height=s.host.getByRole('button',{name:'Изменить высоту блока',exact:true});
 await height.press('Home');
 await expect(s.host.locator('.basic-block-view')).toHaveAttribute('data-basic-mode','line');
 await expect(s.panel).toHaveCount(0);
 await expect(page.locator('style[data-table-space]')).toHaveCount(0);
});
for(const editing of [false,true])for(const mode of ['fixed','full'] as const)test(`TVH11 journal ${editing?'editor':'reader'} ${mode} restores preferred height`,async({page})=>{const s=await seed(page,{rows:3,surface:'journal',editing}),height=s.host.getByRole('button',{name:'Изменить высоту блока',exact:true});await height.press('Home');if(mode==='full')await height.press('End');else for(let i=0;i<6;i++)await height.press('Shift+ArrowDown');const basic=s.host.locator('.basic-block-view'),original={mode:await basic.getAttribute('data-basic-mode'),height:await basic.getAttribute('data-basic-height-mode')};await s.table.hover({position:{x:5,y:5}});await s.trigger.click();await frames(page);await expect(s.panel).toBeVisible();await page.keyboard.press('Escape');await frames(page);expect(await space(s)).toBe(0);expect(await basic.getAttribute('data-basic-mode')).toBe(original.mode);expect(await basic.getAttribute('data-basic-height-mode')).toBe(original.height);});
