import {test,expect,type Page,type Locator} from '@playwright/test';
import {ProjectJournalDriver} from '../support/project-journal-ui.js';
import {createRichTable} from '@tessera-ts/domain';
const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
async function seed(page:Page,table=false,lines=1){
 const d=new ProjectJournalDriver(page);await d.go('/');
 const parent=(await d.legacy({kind:'page.create',title:`Compact ${Date.now()}`})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent,content:'Alpha Beta'})).focus!;
 await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[paragraph('Alpha Beta'),...(table?[createRichTable({rows:3,columns:3,headers:'both'})]:[]),...Array.from({length:lines},(_,i)=>paragraph(i===0?'Tail':`Tail ${i}`))]}});
 await d.go(`/pages/${parent}`);const close=page.getByRole('button',{name:'Закрыть навигатор'});if(await close.isVisible())await close.click();
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('[data-block]').first().click({position:{x:25,y:10}});
 const editor=host.locator('[contenteditable=true]');await expect(editor).toBeFocused();await editor.evaluate(el=>Reflect.set(window,'__compactEditor',el));
 await editor.press('Control+Shift+p');return{d,id,host,editor,toolbar:host.getByRole('toolbar')};
}
async function fits(page:Page,locator:Locator){const b=(await locator.boundingBox())!;expect(b).not.toBeNull();const size=page.viewportSize()!;expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.x+b.width).toBeLessThanOrEqual(size.width+1);expect(b.y+b.height).toBeLessThanOrEqual(size.height+1);expect(await locator.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);}
for(const width of [360,640,799])test(`CEM01 complete compact groups at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:700});const{d,host,editor,toolbar}=await seed(page,true);const before=await d.snapshot();await fits(page,toolbar);
 await toolbar.getByRole('button',{name:'Текст',exact:true}).click();const text=host.getByRole('dialog',{name:'Текст',exact:true});await fits(page,text);
 for(const name of ['Стиль строки','Шрифт'])await expect(text.getByRole('combobox',{name,exact:true})).toBeVisible();await expect(text.getByRole('spinbutton',{name:'Размер шрифта'})).toBeVisible();
 await toolbar.getByRole('button',{name:'Вставка',exact:true}).click();const insert=host.getByRole('dialog',{name:'Вставка',exact:true});await fits(page,insert);
 for(const name of ['Вставить таблицу','Вставить таблицу из буфера','Вставить секцию','Убрать секцию'])await expect(insert.getByRole('button',{name,exact:true})).toBeVisible();
 await insert.press('Escape');await editor.locator('td p').first().click();await toolbar.getByRole('button',{name:'Таблица',exact:true}).click();await fits(page,host.getByRole('dialog',{name:'Таблица',exact:true}));
 const groups:Record<string,string[]>= {'Строки':['Строка выше','Строка ниже','Переместить строку выше','Переместить строку ниже','Удалить строку'],'Столбцы':['Столбец слева','Столбец справа','Переместить столбец влево','Переместить столбец вправо','Удалить столбец'],'Ячейки':['Маркированный список','Нумерованный список','Увеличить отступ списка','Уменьшить отступ списка','Новый абзац в ячейке','Выделить ячейку','Очистить ячейки','После таблицы'],'Копирование':['Копировать таблицу','Копировать таблицу в Markdown'],'Заголовки':['Заголовки сверху','Заголовки слева']};
 for(const [group,names]of Object.entries(groups)){
  await host.getByRole('button',{name:group,exact:true}).click();const panel=host.getByRole('dialog',{name:group,exact:true});await fits(page,panel);
  for(const name of names){const button=panel.getByRole('button',{name,exact:true});await expect(button).toBeVisible();await expect(button).toHaveAttribute('title',/./);await expect(button.locator('svg')).toHaveAttribute('width','16');}
  if(group==='Столбцы'){await expect(panel.getByRole('spinbutton',{name:'Ширина столбца',exact:true})).toBeVisible();await expect(panel.getByRole('separator')).toBeVisible();}
  await panel.press('Escape');
 }
 await expect(host.getByRole('button',{name:'Удалить таблицу',exact:true})).toBeVisible();
 expect(await editor.evaluate(el=>Reflect.get(window,'__compactEditor')===el)).toBe(true);expect(await d.snapshot()).toEqual(before);
 await page.screenshot({path:test.info().outputPath(`compact-${width}.png`)});
});
test('CEM02 dropdown formatting retains selection editor identity and save semantics',async({page})=>{
 const{d,id,host,editor,toolbar}=await seed(page);await editor.locator('p').first().evaluate(el=>{const text=el.firstChild!;getSelection()!.setBaseAndExtent(text,0,text,5);el.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight',bubbles:true}));});
 await toolbar.getByRole('button',{name:'Жирный',exact:true}).click();await expect(editor.locator('strong')).toHaveText('Alpha');
 await toolbar.getByRole('button',{name:'Текст',exact:true}).click();const family=host.getByRole('combobox',{name:'Шрифт',exact:true});await family.focus();await family.selectOption('serif');await expect(editor.locator('p').first()).toHaveCSS('font-family','serif');
 await expect(host.getByRole('dialog',{name:'Текст',exact:true})).not.toBeVisible();await expect(editor).toBeFocused();await toolbar.getByRole('button',{name:'Текст',exact:true}).click();
 await host.getByRole('button',{name:'Очистить формат',exact:true}).click();await expect(host.getByRole('dialog',{name:'Текст',exact:true})).not.toBeVisible();await expect(editor).toBeFocused();
 expect(await editor.evaluate(el=>Reflect.get(window,'__compactEditor')===el)).toBe(true);
 await editor.press('Control+Enter');await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('serif');
});
test('CEM03 nested keyboard Escape closes one layer and keeps editing',async({page})=>{
 const{d,host,editor,toolbar}=await seed(page,true);await editor.locator('td p').first().click();const before=await d.snapshot();
 const trigger=toolbar.getByRole('button',{name:'Таблица',exact:true});await trigger.focus();await trigger.press('Enter');const rows=host.getByRole('button',{name:'Строки',exact:true});await rows.focus();await rows.press('Enter');
 const panel=host.getByRole('dialog',{name:'Строки',exact:true});await expect(panel).toBeVisible();await panel.press('Escape');await expect(panel).not.toBeVisible();await expect(rows).toBeFocused();await expect(trigger).toHaveAttribute('aria-expanded','true');
 await rows.press('Escape');await expect(trigger).toBeFocused();await expect(toolbar).toBeVisible();
 await trigger.press('Enter');await editor.focus();await editor.press('Escape');await expect(host.getByRole('dialog',{name:'Таблица',exact:true})).not.toBeVisible();await expect(trigger).toBeFocused();await expect(toolbar).toBeVisible();
 await trigger.press('Escape');await expect(toolbar).toHaveCount(0);await expect(editor).toBeFocused();expect(await d.snapshot()).toEqual(before);
});
test('CEM04 zoom resize hints and invalid size stay recoverable',async({page})=>{
 await page.setViewportSize({width:640,height:550});const{d,host,toolbar,editor}=await seed(page,false,60);const before=await d.snapshot();
 for(const zoom of [.5,1,2]){await page.evaluate(zoom=>{document.documentElement.style.zoom=String(zoom);},zoom);await toolbar.getByRole('button',{name:'Текст',exact:true}).click();const panel=host.getByRole('dialog',{name:'Текст',exact:true});await fits(page,panel);await page.setViewportSize({width:600,height:500});await fits(page,panel);await page.locator('main').evaluate(async el=>{el.scrollTop+=120;await new Promise<void>(done=>requestAnimationFrame(()=>done()));});await fits(page,panel);await panel.press('Escape');}
 await page.evaluate(()=>{document.documentElement.style.zoom='1';});await toolbar.getByRole('button',{name:'Текст',exact:true}).click();const size=host.getByRole('spinbutton',{name:'Размер шрифта',exact:true});await size.fill('513');await size.press('Enter');await expect(host.getByRole('alert')).toContainText('512');await size.press('Escape');expect(await toolbar.getByRole('button',{name:'Текст',exact:true}).getAttribute('aria-expanded')).toBe('false');await expect(host.getByRole('alert')).toHaveCount(0);await expect(editor).toBeFocused();expect(await d.snapshot()).toEqual(before);
});
