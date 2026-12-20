import {groupedControl} from '../support/editor-menu.js';
import {test,expect,type Page} from '@playwright/test';
import {ProjectJournalDriver,holdRequest} from '../support/project-journal-ui.js';
import {awaitSaved} from '../support/save-state.js';
import {createRichTable,richTableHTML,parseRichDocument} from '../../packages/domain/src/index.js';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const paragraph=(text='')=>({type:'paragraph',content:text?[{type:'text',text}]:[]});
const documentOf=(content:unknown[])=>({type:'doc',schema:1,content});
const semantics=(value:unknown):unknown=>{if(Array.isArray(value))return value.map(semantics);if(value&&typeof value==='object'){const result=Object.fromEntries(Object.entries(value).map(([key,entry])=>[key,semantics(entry)]));if(Array.isArray(result.marks))result.marks.sort((a:unknown,b:unknown)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));return result;}return value;};
const table=(rows=2,columns=2)=>({type:'table',content:Array.from({length:rows},(_,r)=>({type:'tableRow',content:Array.from({length:columns},(_,c)=>({type:'tableCell',content:[paragraph(`R${r}C${c}`)]}))}))});
test('RBT11 final-cell Tab explains a reached row limit without saving or changing the draft',async({page})=>{
 const{d,host,editor}=await seed(page,documentOf([paragraph('Intro'),table(100,1),paragraph('Tail')]));await editor.locator('td p').last().click();await editor.press('End');const before=await d.snapshot(),html=await editor.innerHTML();await editor.press('Tab');await expect(groupedControl(host,'alert')).toContainText('100');await expect(groupedControl(host,'alert')).toContainText('5000');expect(await editor.innerHTML()).toBe(html);expect(await d.snapshot()).toEqual(before);await editor.press('Control+Enter');await awaitSaved(page);expect(await d.snapshot()).toEqual(before);
});
test('RBT05 protected header movement and table boundaries expose reasons while data moves remain available',async({page})=>{
 const{d,host,editor}=await seed(page,documentOf([paragraph('Intro'),createRichTable({rows:3,columns:3,headers:'both'}),paragraph('Tail')]));await editor.locator('th p').first().click();const before=await d.snapshot();await menu(page);
 for(const name of['Переместить строку ниже','Переместить столбец вправо']){const button=groupedControl(host,'button',{name,exact:true});await expect(button).toBeDisabled();await expect(button).toHaveAttribute('title',/заголов|шап/i);}
 await editor.locator('tr').nth(1).locator('td p').first().click();for(const name of['Переместить строку ниже','Переместить столбец вправо'])await expect(groupedControl(host,'button',{name,exact:true})).toBeEnabled();
 await editor.locator('tr').last().locator('td p').last().click();for(const name of['Переместить строку ниже','Переместить столбец вправо']){const button=groupedControl(host,'button',{name,exact:true});await expect(button).toBeDisabled();await expect(button).toHaveAttribute('title',/границ|послед/i);}expect(await d.snapshot()).toEqual(before);
});
async function seed(page:Page,document:unknown=documentOf([paragraph('AlphaBeta')]),timing?:{mount:number}){
 const d=new ProjectJournalDriver(page);await d.go('/');
 const root=(await d.legacy({kind:'page.create',title:`Table ${Date.now()}`})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
 await d.legacy({kind:'block.content.set',uuid:id,document});await d.go(`/pages/${root}`);
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
 if((page.viewportSize()?.width??1280)<600){const sidebar=groupedControl(page,'button',{name:'Показать/скрыть левый сайдбар',exact:true});if(await sidebar.getAttribute('aria-expanded')==='true')await sidebar.click();}
 const mounted=Date.now();const first=host.locator('.rich-readonly > p').first();if(await first.count())await first.click();else await host.locator('.rich-readonly').click();
 const editor=host.locator('[contenteditable=true].rich-block');await expect(editor).toBeVisible();if(timing)timing.mount=Date.now()-mounted;
 return{d,id,root,host,editor};
}
async function menu(page:Page){await page.keyboard.press('Control+Shift+P');await expect(groupedControl(page,'toolbar',{name:'Меню редактирования'})).toBeVisible();}
async function paste(editor:ReturnType<Page['locator']>,text:string,html='',literal=false){await editor.evaluate((element,input)=>{if(input.literal)element.dispatchEvent(new KeyboardEvent('keydown',{key:'V',code:'KeyV',ctrlKey:true,shiftKey:true,bubbles:true,cancelable:true}));const clipboardData=new DataTransfer();clipboardData.setData('text/plain',input.text);if(input.html)clipboardData.setData('text/html',input.html);element.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));},{text,html,literal});}
async function copy(editor:ReturnType<Page['locator']>,markdown=false){return editor.evaluate((element,isMarkdown)=>{element.dispatchEvent(new CustomEvent('tessera:table-copy-mode',{detail:isMarkdown?'markdown':'table'}));const clipboardData=new DataTransfer();element.dispatchEvent(new ClipboardEvent('copy',{clipboardData,bubbles:true,cancelable:true}));return{html:clipboardData.getData('text/html'),text:clipboardData.getData('text/plain')};},markdown);}

test('RBT17 pointer width resize commits once and cancellation leaves the document unchanged',async({page})=>{
 const{d,id,host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);
 const handle=groupedControl(host,'separator',{name:'Изменить ширину столбца'});await handle.scrollIntoViewIfNeeded();const box=await handle.boundingBox();expect(box).not.toBeNull();
 await page.mouse.move(box!.x+box!.width/2,box!.y+box!.height/2);await page.mouse.down();await page.mouse.move(box!.x+80,box!.y);await page.keyboard.press('Escape');await page.mouse.up();
 await expect(groupedControl(host,'spinbutton',{name:'Ширина столбца',exact:true})).toHaveValue('');
 await handle.scrollIntoViewIfNeeded();const second=await handle.boundingBox();await page.mouse.move(second!.x+second!.width/2,second!.y+second!.height/2);await page.mouse.down();await page.mouse.move(second!.x+100,second!.y);await page.mouse.up();
 await expect.poll(async()=>await groupedControl(host,'spinbutton',{name:'Ширина столбца',exact:true}).inputValue()).toMatch(/^\d+$/);
 const resized=Number(await groupedControl(host,'spinbutton',{name:'Ширина столбца',exact:true}).inputValue());await page.keyboard.press('Control+Enter');await expect.poll(async()=>{const saved=parseRichDocument((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document),table=saved.content.find(n=>n.type==='table');return table?.type==='table'?table.content.map(row=>row.content[0]?.attrs?.width):[];}).toEqual([resized,resized]);
});

test('RBT25 simple GFM copy reimports as a table with a separator',async({page})=>{
 const input=createRichTable({rows:2,columns:2,headers:'top'});const{editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));await editor.locator('th p').first().click();
 const copied=await copy(editor,true);expect(copied.text).toContain('| --- | --- |');expect(copied.html).toBe('');await editor.press('Control+End');await paste(editor,copied.text);await expect(editor.locator('table')).toHaveCount(2);
});
test('RBT26 RBT30 RBT31 HTML profile round-trips matrix headings lists typography and column widths',async({page})=>{
 const original=parseRichDocument(documentOf([{type:'table',attrs:{tesseraHeaderRows:true,tesseraHeaderColumns:true},content:[{type:'tableHeaderRow',content:[{type:'tableCell',attrs:{colwidth:[140]},content:[paragraph('Key')]},{type:'tableCell',content:[paragraph('Value')]}]},{type:'tableRow',content:[{type:'tableCell',attrs:{header:true,colwidth:[140]},content:[paragraph('Label')]},{type:'tableCell',content:[{type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'paragraph',attrs:{style:{fontFamily:'Georgia',fontSizeOverride:22}},content:[{type:'text',text:'Rich',marks:[{type:'foreground',attrs:{color:'#123456'}},{type:'bold'}]}]}]}]},{type:'heading',attrs:{style:{fontSize:20}},content:[{type:'text',text:'Heading'}]}]}]}]}]));
 const source=original.content[0];if(source?.type!=='table')throw Error('Invalid table fixture');const html=richTableHTML(source);
 const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),paragraph('Tail')]));
 const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set'&&Reflect.get(p.command,'uuid')===id);
 try{
 await editor.locator('p').last().click();await paste(editor,'Rich',html);await expect(editor.locator('ol')).toHaveAttribute('start','3');await expect(editor.locator('h3')).toHaveText('Heading');
 await editor.locator('td p').last().click();const copied=await copy(editor);expect(copied.html).toContain('data-tessera-table');expect(copied.html).toContain('font-size:22px');
 await page.keyboard.press('Control+Enter');await expect.poll(hold.entered).toBe(true);await expect(page.getByRole('status')).toHaveText('Сохранение…');
 hold.release();await awaitSaved(page);
 const saved=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document as {content:unknown[]};expect(semantics(saved.content.find(n=>typeof n==='object'&&n!==null&&'type'in n&&n.type==='table'))).toEqual(semantics(source));
 }finally{await hold.dispose();}
});
test('RBT27 unsupported export produces an explicit loss report and keeps the draft',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[paragraph('Safe'),{type:'futureWidget',content:[{type:'paragraph',content:[{type:'text',text:'Unknown'}]}]}]}]}]};const{editor,host}=await seed(page,documentOf([input]));await editor.locator('td p').first().click();const value=await copy(editor,true);expect(value.text).toBe('');await expect(groupedControl(host,'alert')).toContainText('потерь');await expect(editor.locator('td')).toContainText('Unknown');
});

test('RBT01 creates a matrix inside the same graph block and saves its dimensions',async({page})=>{
 const{d,id,host,editor}=await seed(page);const before=await d.snapshot();
 await editor.press('Control+Home');await editor.press('ArrowRight');await menu(page);
 await groupedControl(host,'combobox',{name:'Шапка новой таблицы'}).selectOption('both');
 await groupedControl(host,'button',{name:'Вставить таблицу',exact:true}).click();
 await expect(editor.locator('table tr')).toHaveCount(3);await expect(editor.locator('table tr').first().locator('th')).toHaveCount(3);
 await page.keyboard.insertText('Matrix cell');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('Matrix cell');
 expect((await d.snapshot()).blocks.map(b=>b.uuid)).toEqual(before.blocks.map(b=>b.uuid));
});

test('RBT09 Tab in an inner list navigates cells rather than indenting the graph or list',async({page})=>{
 const input=table();input.content[0]!.content[0]!.content=[{type:'bulletList',content:[{type:'listItem',content:[paragraph('List item')]}]}] as unknown as ReturnType<typeof paragraph>[];
 const{d,editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));const before=await d.snapshot();
 await editor.locator('li').first().click();await page.keyboard.press('Tab');
 await page.keyboard.insertText('X');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks)).toContain('XR0C1');
 expect((await d.snapshot()).blocks.map(b=>b.uuid)).toEqual(before.blocks.map(b=>b.uuid));
});

test('RBT23 empty one-cell table survives explicit commit and browser reload',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[paragraph()]}]}]};
 const{d,id,editor}=await seed(page,documentOf([input]));
 await editor.locator('td p').click();await page.keyboard.insertText('x');await page.keyboard.press('Backspace');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>(await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(true);
 await page.reload();await expect(page.locator(`[data-block="${id}"] table`)).toBeVisible();
});

test('RBT13 clipboard TSV grows a table and retains trailing empty cells and rows',async({page})=>{
 const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]));
 await editor.locator('td p').first().click();await paste(editor,'A\tB\t\r\n\t\t\r\n');
 await expect(editor.locator('tr')).toHaveCount(2);await expect(editor.locator('tr').first().locator('td')).toHaveCount(3);
 await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('"text":"B"');
 const saved=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document as {content:{type:string;content?:{content:unknown[]}[]}[]};
 expect(saved.content.find(n=>n.type==='table')?.content?.map(r=>r.content.length)).toEqual([3,3]);
});

test('RBT15 clipboard ragged TSV is rejected before any document or graph change',async({page})=>{
 const{d,id,host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));
 await editor.locator('td p').first().click();const before=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document;
 await paste(editor,'A\tB\nC');await expect(groupedControl(host,'alert')).toContainText('прямоуголь');
 expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document).toEqual(before);
 await expect(editor.locator('td').first()).toHaveText('R0C0');
});

test('RBT16 clears a selected cell range without deleting table dimensions',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));
 await editor.locator('td p').first().click();await menu(page);
 await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();
 await page.keyboard.press('Shift+ArrowRight');await page.keyboard.press('Shift+ArrowDown');
 await groupedControl(host,'button',{name:'Очистить ячейки',exact:true}).click();
 await expect(editor.locator('tr')).toHaveCount(2);await expect(editor.locator('td')).toHaveCount(4);
 await expect(editor.locator('td')).toHaveText(['','','','']);
});

test('RBT29 explicit literal clipboard paste stays in one cell with its markup and tabs',async({page})=>{
 const{editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));
 await editor.locator('td p').first().click();await paste(editor,'**literal**\tvalue\nline','',true);
 await expect(editor.locator('td').first()).toContainText('**literal**');await expect(editor.locator('td').nth(1)).toHaveText('R0C1');
 await expect(editor.locator('td').first().locator('strong')).toHaveCount(0);
});

test('RBT18 matrix header relationships and clicked empty-cell focus survive reading to editing',async({page})=>{
 const input={type:'table',content:[{type:'tableHeaderRow',content:[{type:'tableCell',content:[paragraph('Criteria')]},{type:'tableCell',content:[paragraph('Variant')]}]},{type:'tableRow',content:[{type:'tableCell',attrs:{header:true},content:[paragraph('Price')]},{type:'tableCell',content:[paragraph()]}]}]};
 const{d,id,host,editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));
 await editor.press('Control+Enter');
 const reader=host.locator('.rich-readonly');await expect(reader.locator('tr').first().locator('th').first()).toHaveAttribute('scope','col');
 await expect(reader.locator('tr').nth(1).locator('th')).toHaveAttribute('scope','row');
 await reader.locator('tr').nth(1).locator('td').click();await page.keyboard.insertText('Z');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('"text":"Z"');
 const saved=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document as {content:{type:string;content?:{content:{content:unknown[]}[]}[]}[]};
 expect(saved.content.find(node=>node.type==='table')?.content?.[1]?.content[1]?.content).toEqual([paragraph('Z')]);
});

test('RBT02 unavailable insertion targets preserve the document and revision',async({page})=>{
 const{d,host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);const before=await d.snapshot();
 await expect(groupedControl(host,'button',{name:'Вставить таблицу',exact:true})).toBeDisabled();await expect(groupedControl(host,'button',{name:'Вставить таблицу',exact:true})).toHaveAttribute('title',/верхнего уровня/);
 expect(await d.snapshot()).toEqual(before);
});
test('RBT03 lists headings links and marks persist within their own cell',async({page})=>{
 const{d,id,host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));
 await editor.locator('td p').first().click();await page.keyboard.press('End');await menu(page);await groupedControl(host,'button',{name:'Нумерованный список',exact:true}).click();
 await page.keyboard.press('Enter');await page.keyboard.press('Control+b');await page.keyboard.insertText('Second item');await page.keyboard.press('Control+b');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('Second item');
 await expect(host.locator('.rich-readonly ol li')).toHaveCount(2);await expect(host.locator('.rich-readonly strong')).toHaveText('Second item');await expect(host.locator('.rich-readonly td').nth(1)).toHaveText('R0C1');
});
test('RBT04 an opaque cell is preserved while its supported neighbor is edited',async({page})=>{
 const future={type:'futureWidget',attrs:{token:17},content:[{type:'text',text:'Retain opaque content'}]};
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[future]},{type:'tableCell',content:[paragraph('Neighbor')]}]}]};
 const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));await expect(editor.locator('[data-rich-table-opaque]')).toHaveText('Retain opaque content');
 await editor.locator('td').nth(1).locator('p').click();await page.keyboard.press('End');await page.keyboard.insertText(' edited');await page.keyboard.press('Control+Enter');
 await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('Neighbor edited');
 expect(JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain(JSON.stringify(future));
});
test('RBT05 toggles independent top and left header modes without changing cell text',async({page})=>{
 const{host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);
 await groupedControl(host,'button',{name:'Заголовки сверху',exact:true}).click();await expect(editor.locator('tr').first().locator('th')).toHaveCount(2);
 await groupedControl(host,'button',{name:'Заголовки слева',exact:true}).click();await expect(editor.locator('tr').nth(1).locator('th')).toHaveCount(1);
 await groupedControl(host,'button',{name:'Заголовки сверху',exact:true}).click();await expect(editor.locator('th')).toHaveCount(2);await expect(editor.locator('tr').first().locator('th')).toHaveAttribute('scope','row');
 await expect(editor.locator('tr').first()).toContainText('R0C0');await expect(editor.locator('tr').nth(1)).toContainText('R1C1');
});
test('RBT06 menu movement retains complete row and column contents',async({page})=>{
 const{host,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('tr').nth(1).locator('td p').first().click();await menu(page);
 await groupedControl(host,'button',{name:'Переместить строку выше',exact:true}).click();await expect(editor.locator('tr').first().locator('td')).toHaveText(['R1C0','R1C1']);
 await editor.locator('tr').first().locator('td p').nth(1).click();await groupedControl(host,'button',{name:'Переместить столбец влево',exact:true}).click();await expect(editor.locator('tr').first().locator('td')).toHaveText(['R1C1','R1C0']);await expect(editor.locator('tr').nth(1).locator('td')).toHaveText(['R0C1','R0C0']);
});
test('RBT07 deleting the final dimension removes just the table and retains surrounding text',async({page})=>{
 const{host,editor}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]));await editor.locator('td p').click();await menu(page);await groupedControl(host,'button',{name:'Удалить строку',exact:true}).click();
 await expect(editor.locator('table')).toHaveCount(0);await expect(editor).toContainText('Intro');await expect(editor).toContainText('Tail');
});
test('RBT08 legacy merged cells remain editable with incompatible structural commands disabled',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',attrs:{colspan:2},content:[paragraph('Merged')]}]},{type:'tableRow',content:[{type:'tableCell',content:[paragraph('Left')]},{type:'tableCell',content:[paragraph('Right')]}]}]};
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));await editor.locator('td p').first().click();await page.keyboard.press('End');await page.keyboard.insertText(' edited');await menu(page);
 await expect(groupedControl(host,'button',{name:'Удалить строку',exact:true})).toBeDisabled();await expect(groupedControl(host,'button',{name:'Удалить таблицу',exact:true})).toBeEnabled();await expect(editor.locator('td').first()).toHaveAttribute('colspan','2');await expect(editor.locator('td').first()).toHaveText('Merged edited');
});
test('RBT10 list Enter and ShiftEnter stay within the cell and commit adds no extra item',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'orderedList',content:[{type:'listItem',content:[paragraph('First')]}]}]}]}]};
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));await editor.locator('li p').click();await page.keyboard.press('End');await page.keyboard.press('Enter');await page.keyboard.insertText('Second');await page.keyboard.press('Shift+Enter');await page.keyboard.insertText('line');await page.keyboard.press('Control+Enter');
 await expect(host.locator('.rich-readonly li')).toHaveCount(2);await expect(host.locator('.rich-readonly li').nth(1)).toContainText('Second');await expect(host.locator('.rich-readonly li').nth(1).locator('br:not([data-rich-read-line-end])')).toHaveCount(1);
});
test('RBT11 table boundary keys and the after-table action have no keyboard trap',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]));await editor.locator('td p').click();await page.keyboard.press('Tab');await expect(editor.locator('tr')).toHaveCount(2);await page.keyboard.insertText('New row');
 await menu(page);await groupedControl(host,'button',{name:'После таблицы',exact:true}).click();await page.keyboard.insertText('After ');await expect(editor.locator(':scope > p').last()).toHaveText('After Tail');
 await editor.locator('td p').first().click();await page.keyboard.press('Shift+Tab');await page.keyboard.insertText(' before');await expect(editor.locator(':scope > p').first()).toHaveText('Intro before');
});
test('RBT12 composition and Escape keep table data and outer key ownership intact',async({page})=>{
 const{editor,host,d,id}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();const before=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document;
 await editor.evaluate(element=>{element.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true,data:''}));element.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,bubbles:true,cancelable:true}));element.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:''}));});
 await menu(page);await editor.press('Escape');await expect(groupedControl(host,'toolbar')).toHaveCount(0);expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document).toEqual(before);
});
test('RBT14 a matching rectangular selection receives all pasted cells in order',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();await page.keyboard.press('Shift+ArrowRight');await page.keyboard.press('Shift+ArrowDown');await paste(editor,'A\tB\nC\tD');
 await expect(editor.locator('td')).toHaveText(['A','B','C','D']);await expect(editor.locator('table table')).toHaveCount(0);
});
test('RBT19 unchanged confirm reopen and confirm do not advance the graph revision',async({page})=>{
 const{d,id,editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));const before=await d.snapshot();await editor.press('Control+Enter');await host.locator('.rich-readonly td').first().click();await host.locator('[contenteditable=true].rich-block').press('Control+Enter');
 expect((await d.snapshot()).revision).toBe(before.revision);expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document).toEqual(before.blocks.find(b=>b.uuid===id)?.document);
});
test('RBT21 an unsaved table creation undoes locally without committing the cancelled table',async({page})=>{
 await page.addInitScript(()=>{const original=window.setTimeout.bind(window);window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===700?20000:delay,...args)) as typeof window.setTimeout;});
 const{d,editor,host}=await seed(page);await editor.press('Control+End');await menu(page);const before=await d.snapshot();await groupedControl(host,'button',{name:'Вставить таблицу',exact:true}).click();await expect(editor.locator('table')).toHaveCount(1);await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await expect(editor.locator('table')).toHaveCount(0);
 expect((await d.snapshot()).revision).toBe(before.revision);await expect(editor).toContainText('AlphaBeta');
});
test('RBT24 deleting the final empty table restores reversible leaf removal',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[paragraph()]}]}]};const{d,id,editor,host}=await seed(page,documentOf([input]));await editor.locator('td p').click();await menu(page);await groupedControl(host,'button',{name:'Удалить таблицу',exact:true}).click();await expect(editor.locator('table')).toHaveCount(0);await editor.press('Control+Enter');await expect.poll(async()=>(await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(false);await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await expect.poll(async()=>(await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(true);
});
test('RBT28 explicit plain paste outside tables is literal and explicit TSV mode creates a table',async({page})=>{
 const{editor,host}=await seed(page);await editor.press('Control+End');await paste(editor,'**literal**\tvalue','',true);await expect(editor).toContainText('**literal**');await expect(editor.locator('table')).toHaveCount(0);await menu(page);await groupedControl(host,'button',{name:'Вставить таблицу из буфера',exact:true}).click();await paste(editor,'A\tB\nC\tD');await expect(editor.locator('tr')).toHaveCount(2);await expect(editor.locator('td')).toHaveText(['A','B','C','D']);
});

test('RBT20 stale table save keeps foreign authority and the complete recoverable draft',async({page})=>{
 const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));
 const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set'&&Reflect.get(p.command,'uuid')===id);
 try{await editor.locator('td p').first().click();await page.keyboard.insertText('Local table draft');await expect.poll(hold.entered).toBe(true);await d.legacy({kind:'block.update',uuid:id,content:'Foreign writer'});const foreign=await d.snapshot();hold.release();await expect(groupedControl(page,'alert').filter({hasText:/STALE/})).toBeVisible();expect(await d.snapshot()).toEqual(foreign);await expect(editor.locator('td').first()).toContainText('Local table draft');}finally{await hold.dispose();}
});
test('RBT21 typing table creation saved acknowledgement and shared undo preserve the preceding edit',async({page})=>{
 const{d,id,editor,host}=await seed(page);await editor.press('Control+End');await page.keyboard.insertText(' preceding');await menu(page);await groupedControl(host,'button',{name:'Вставить таблицу',exact:true}).click();await awaitSaved(page);await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).not.toContain('"type":"table"');expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.content).toBe('AlphaBeta preceding');
});
for(const name of ['Typed and erased block is removed on commit','Emptying a block with children keeps the block','Leaving the block by activating another one also settles it','Untouched blocks are not swept','Autosave inside an open editing pass does not remove the block','Removed block returns on undo','Escape removes an empty childless block','Escape keeps an emptied block that still has children','Escape with the open menu closes only the menu','Escape leaves a non-empty block intact'])test(name,async({page})=>{
 const{d,id,root,host,editor}=await seed(page);const children=name.includes('children'),untouched=name.includes('Untouched'),other=name.startsWith('Leaving');
 const child=children?(await d.legacy({kind:'block.insert',parent:id,content:'Child'})).focus:undefined;
 const next=other||untouched?(await d.legacy({kind:'block.insert',parent:root,content:untouched?'':'Other'})).focus:undefined;
 if(child||next){await page.reload();await host.locator('.rich-readonly').click();await expect(editor).toBeVisible();}
 const original=await d.snapshot();
 if(name.includes('non-empty')){await editor.press('Escape');expect((await d.snapshot()).blocks).toEqual(original.blocks);return;}
 await editor.fill('');
 if(name.includes('open menu')){await menu(page);await editor.press('Escape');await expect(groupedControl(host,'toolbar')).toHaveCount(0);expect((await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(true);return;}
 if(name.startsWith('Autosave')){await awaitSaved(page);expect((await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(true);await expect(editor).toBeVisible();return;}
 if(other){await page.locator(`[data-testid=block-row][data-uuid="${next}"] .rich-readonly`).click();}else await editor.press(name.startsWith('Escape')?'Escape':'Control+Enter');
 await expect.poll(async()=>(await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(children);
 const saved=await d.snapshot();if(child)expect(saved.blocks.find(b=>b.uuid===child)).toEqual(original.blocks.find(b=>b.uuid===child));if(untouched){const retained=saved.blocks.find(b=>b.uuid===next)!,previous=original.blocks.find(b=>b.uuid===next)!;expect([retained.uuid,retained.parent,retained.page,retained.document]).toEqual([previous.uuid,previous.parent,previous.page,previous.document]);}
 if(!children){await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await expect.poll(async()=>(await d.snapshot()).blocks.some(b=>b.uuid===id)).toBe(true);const restored=(await d.snapshot()).blocks.find(b=>b.uuid===id)!;expect([restored.uuid,restored.parent,restored.order]).toEqual([id,root,original.blocks.find(b=>b.uuid===id)!.order]);}
});
for(const name of ['Content that cannot be projected is not treated as empty','A malformed settle is reported like any rejected save'])test(name,async({page})=>{
 const{d,id,editor}=await seed(page);const before=await d.snapshot();
 await page.route('**/local/editor',async route=>{const raw:unknown=route.request().postDataJSON();if(raw&&typeof raw==='object'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&'kind'in raw.command&&['block.content.set','block.content.settle'].includes(String(raw.command.kind))){await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Invalid rich block document: malformed settle'})});return;}await route.continue();});
 await editor.fill('Recoverable draft');await editor.press('Control+Enter');await expect(groupedControl(page,'alert').filter({hasText:/malformed settle/})).toBeVisible();expect((await d.snapshot()).blocks.find(b=>b.uuid===id)).toEqual(before.blocks.find(b=>b.uuid===id));await expect(editor).toContainText('Recoverable draft');
});

test('performance fixed 100x20 mixed table mount input and 20x10 paste budgets',async({page,browserName})=>{
 test.setTimeout(120000);
 const words=Array.from({length:20},(_,i)=>String.fromCharCode(97+i)).join(' '),input={type:'table',content:Array.from({length:100},(_,r)=>({type:'tableRow',content:Array.from({length:20},(_,c)=>({type:'tableCell',content:(r*20+c)%10===0?[{type:'bulletList',content:[{type:'listItem',content:[paragraph(words)]}]}]:[paragraph(words)]}))}))};
 const timing={mount:0};const{editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]),timing);await editor.locator('td p').nth(1).click();
 await editor.evaluate(element=>{const samples={values:[]as number[]};(window as unknown as {rbtPerformance:typeof samples}).rbtPerformance=samples;element.addEventListener('keydown',event=>{if((event as KeyboardEvent).key!=='x')return;const start=performance.now();requestAnimationFrame(()=>setTimeout(()=>samples.values.push(performance.now()-start),0));},true);});
 for(let i=0;i<120;i++){await page.keyboard.press('x');await page.waitForFunction(count=>(window as unknown as {rbtPerformance:{values:number[]}}).rbtPerformance.values.length===count,i+1);}
 const samples=await editor.evaluate(element=>({values:(window as unknown as {rbtPerformance:{values:number[]}}).rbtPerformance.values.slice(20),cells:element.querySelectorAll('td,th').length}));
 const tsv=Array.from({length:20},(_,r)=>Array.from({length:10},(_,c)=>`${r}:${c}`).join('\t')).join('\n');
 const pasteMs=await editor.evaluate(async(element,text)=>{const data=new DataTransfer();data.setData('text/plain',text);const start=performance.now();element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));await new Promise<void>(done=>requestAnimationFrame(()=>setTimeout(done,0)));return performance.now()-start;},tsv);
 const sorted=[...samples.values].sort((a,b)=>a-b),p95=sorted[Math.ceil(sorted.length*.95)-1]!;
 const performancePath=test.info().outputPath('performance-raw.json');mkdirSync(dirname(performancePath),{recursive:true});writeFileSync(performancePath,JSON.stringify({host:process.platform,node:process.version,browserName,input:'native-keydown',seed:20261112,fixture:{rows:100,columns:20,words:20,listPercent:10},warmup:20,inputs:100,mountMs:timing.mount,keyToNextPaintMs:samples.values,p95,pasteMs,budgets:{mount:1500,p95:100,paste:1000}},null,2));await test.info().attach('performance-raw',{path:performancePath,contentType:'application/json'});
 expect(samples.cells).toBe(2000);expect(timing.mount).toBeLessThanOrEqual(1500);expect(p95).toBeLessThanOrEqual(100);expect(pasteMs).toBeLessThanOrEqual(1000);
});
for(const width of [360,1280])for(const zoom of [.5,1,2])test(`RBT18 accessibility table controls at ${width}px zoom ${zoom}`,async({page})=>{
 await page.setViewportSize({width,height:900});const{d,editor,host}=await seed(page,documentOf([paragraph('Intro'),createRichTable({rows:3,columns:3,headers:'both'}),paragraph('Tail')]));await page.evaluate(value=>{document.documentElement.style.zoom=String(value);},zoom);await editor.locator('td p').first().click();await menu(page);const before=await d.snapshot();
 const control=groupedControl(host,'button',{name:'После таблицы',exact:true});await insertionByKeyboard(page,host);await expect(groupedControl(host,'spinbutton',{name:'Строк в новой таблице',exact:true})).toBeFocused();await cellsByKeyboard(page,host);for(let i=0;i<60;i++){if(await control.evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}await expect(control).toBeFocused();await control.press('Enter');await expect(editor).toBeFocused();expect((await d.snapshot()).revision).toBe(before.revision);
 await editor.press('Control+Enter');await expect(host.locator('th[scope=col]')).toHaveCount(3);await expect(host.locator('th[scope=row]')).toHaveCount(2);expect(await host.locator('.tableWrapper').evaluate(el=>el.scrollWidth>=el.clientWidth)).toBe(true);
});

test('RBT15 rejects deeply nested HTML lists and oversized HTML tables before changing the draft',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]));await editor.locator('td p').click();const before=await editor.innerHTML();
 let html='<p>Deep</p>';for(let i=0;i<9;i++)html=`<ul><li><p>Item</p>${html}</li></ul>`;await paste(editor,'Deep',html);await expect(groupedControl(host,'alert')).toContainText('8');expect(await editor.innerHTML()).toBe(before);
 await editor.press('Control+End');await paste(editor,'Large','<table>'+Array.from({length:101},()=>'<tr><td>Value</td></tr>').join('')+'</table>');await expect(groupedControl(host,'alert')).toContainText('100');expect(await editor.innerHTML()).toBe(before);
});
test('RBT13 RBT14 RBT15 range copy emits rich HTML plus TSV and mismatched paste is atomic',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();await page.keyboard.press('Shift+ArrowRight');await page.keyboard.press('Shift+ArrowDown');const copied=await copy(editor);expect(copied.text).toBe('R0C0\tR0C1\r\nR1C0\tR1C1\r\n');expect(copied.html).toContain('data-tessera-table');
 await paste(editor,'A\tB');await expect(groupedControl(host,'alert')).toContainText('не совпадает');await expect(editor.locator('td')).toHaveText(['R0C0','R0C1','R1C0','R1C1']);await paste(editor,copied.text,copied.html);await expect(editor.locator('td')).toHaveText(['R0C0','R0C1','R1C0','R1C1']);
});
test('RBT12 physical AltArrow inside a table moves the graph block with its complete document',async({page})=>{
 const{d,id,root,editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));const prior=(await d.legacy({kind:'block.insert',parent:root,anchor:{block:id,placement:'before'},content:'Prior'})).focus!;await page.reload();await host.locator('.rich-readonly > p').first().click();await editor.locator('td p').first().click();const before=(await d.snapshot()).blocks.find(b=>b.uuid===id)?.document;
 await editor.evaluate(element=>element.dispatchEvent(new KeyboardEvent('keydown',{key:'Unrelated character',code:'ArrowRight',altKey:true,bubbles:true,cancelable:true})));await expect.poll(async()=>(await d.snapshot()).blocks.find(b=>b.uuid===id)?.parent).toBe(prior);expect((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document).toEqual(before);
});
test('RBT21 consecutive local and shared undos do not resurrect cancelled tables',async({page})=>{
 const{d,id,editor,host}=await seed(page);await page.evaluate(()=>{const schedule=window.setTimeout.bind(window);window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>schedule(handler,delay===700?20000:delay,...args))as typeof window.setTimeout;});await editor.press('Control+End');await page.keyboard.insertText(' preceding');await menu(page);const insert=groupedControl(host,'button',{name:'Вставить таблицу',exact:true});await insert.click();await groupedControl(host,'button',{name:'После таблицы',exact:true}).click();await insert.click();await expect(editor.locator('table')).toHaveCount(2);await editor.press('Control+z');await page.keyboard.press('Control+z');await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).not.toContain('"type":"table"');await expect.poll(async()=>(await d.snapshot()).blocks.find(b=>b.uuid===id)?.content).toBe('AlphaBeta preceding');if(!await editor.count())await host.locator('.rich-readonly').click();await editor.press('Control+Enter');await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await expect.poll(async()=>(await d.snapshot()).blocks.find(b=>b.uuid===id)?.content).toBe('AlphaBeta');
});
for(const width of [50,180,400])test(`RBT17 RBT18 explicit one-column width ${width} matches in editor and reader`,async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',attrs:{width},content:[paragraph('Fixed')]}]}]};const{editor,host}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));expect(await editor.locator('td').evaluate(el=>el.getBoundingClientRect().width)).toBeCloseTo(width,0);await editor.press('Control+Enter');expect(await host.locator('.rich-readonly td').evaluate(el=>el.getBoundingClientRect().width)).toBeCloseTo(width,0);
});
test('RBT18 accessibility keyboard alone enters the table toolbar and reaches the exit action',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await insertionByKeyboard(page,host);const first=groupedControl(host,'spinbutton',{name:'Строк в новой таблице',exact:true});await expect(first).toBeFocused();await cellsByKeyboard(page,host);for(let i=0;i<60;i++){if(await groupedControl(host,'button',{name:'После таблицы',exact:true}).evaluate(el=>el===document.activeElement))break;await page.keyboard.press('Tab');}await expect(groupedControl(host,'button',{name:'После таблицы',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect(editor).toBeFocused();
});
test('RBT12 Escape clears a selected range before closing the table toolbar',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();await expect(editor.locator('.selectedCell')).toHaveCount(1);await page.keyboard.press('Escape');await expect(editor.locator('.selectedCell')).toHaveCount(0);await expect(groupedControl(host,'toolbar')).toBeVisible();await page.keyboard.press('Escape');await expect(groupedControl(host,'toolbar')).toHaveCount(0);
});
test('RBT21 native whole-table deletion undoes locally before acknowledgement',async({page})=>{
 const{d,editor,host}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]));await editor.locator('td p').click();await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();const before=await d.snapshot();await editor.press('Backspace');await expect(editor.locator('table')).toHaveCount(0);await page.keyboard.press('Control+z');await expect(host.locator('[contenteditable=true] table')).toHaveCount(1);expect((await d.snapshot()).revision).toBe(before.revision);
});
test('RBT17 ending the pass during a resize commits the current gesture exactly once',async({page})=>{
 const{d,id,editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);const handle=groupedControl(host,'separator',{name:'Изменить ширину столбца'});await handle.scrollIntoViewIfNeeded();const box=await handle.boundingBox();await page.mouse.move(box!.x+10,box!.y+10);await page.mouse.down();await page.mouse.move(box!.x+80,box!.y+10);await page.keyboard.press('Control+Enter');await page.mouse.up();await expect.poll(async()=>{const doc=parseRichDocument((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document),saved=doc.content.find(n=>n.type==='table');return saved?.type==='table'?saved.content[0]?.content[0]?.attrs?.width:undefined;}).toBeGreaterThan(0);const saved=await d.snapshot();await host.locator('.rich-readonly > p').first().click();await host.locator('[contenteditable=true]').press('Control+Enter');expect((await d.snapshot()).revision).toBe(saved.revision);
});
test('RBT17 resizing an explicit column previews visually without changing the authoritative document',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',attrs:{width:180},content:[paragraph('A')]},{type:'tableCell',attrs:{width:200},content:[paragraph('B')]}]}]};const{d,editor,host}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);const before=await d.snapshot(),handle=groupedControl(host,'separator',{name:'Изменить ширину столбца'});await handle.scrollIntoViewIfNeeded();const box=await handle.boundingBox();await page.mouse.move(box!.x+10,box!.y+10);await page.mouse.down();await page.mouse.move(box!.x+80,box!.y+10);await expect.poll(()=>editor.locator('td').first().evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(180);expect((await d.snapshot()).revision).toBe(before.revision);await page.keyboard.press('Escape');await page.mouse.up();expect(await editor.locator('td').first().evaluate(el=>el.getBoundingClientRect().width)).toBeCloseTo(180,0);expect((await d.snapshot()).blocks).toEqual(before.blocks);
});
test('RBT03 heading levels one through six format only the active cell paragraph',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);const style=groupedControl(host,'combobox',{name:'Стиль строки',exact:true});for(let level=1;level<=6;level++){await style.selectOption(String(level));await expect(editor.locator(`td h${level}`)).toHaveText('R0C0');await expect(editor.locator('td').nth(1).locator('p')).toHaveText('R0C1');}await editor.press('Control+Enter');await expect(host.locator('.rich-readonly td h6')).toHaveText('R0C0');
});
test('RBT19 RBT21 a late acknowledgement keeps the table and does not resurrect undone typing',async({page})=>{
 const{d,id,editor,host}=await seed(page);await editor.press('Control+End');await menu(page);const hold=await holdRequest(page,p=>p.command!==null&&typeof p.command==='object'&&Reflect.get(p.command,'kind')==='block.content.set'&&Reflect.get(p.command,'uuid')===id,true);
 try{await groupedControl(host,'button',{name:'Вставить таблицу',exact:true}).click();await expect.poll(hold.entered).toBe(true);await page.keyboard.insertText('Newer');await editor.press('Control+z');await expect(editor.locator('table')).toHaveCount(1);hold.release();await expect(editor.locator('table')).toHaveCount(1);await editor.press('Control+Enter');await expect.poll(async()=>JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).not.toContain('Newer');expect(JSON.stringify((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document)).toContain('"type":"table"');}finally{await hold.dispose();}
});
test('RBT10 Enter on an empty list item exits the list inside the same cell',async({page})=>{
 const input={type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'bulletList',content:[{type:'listItem',content:[paragraph('First')]}]}]}]}]};const{d,editor}=await seed(page,documentOf([paragraph('Intro'),input,paragraph('Tail')]));const before=await d.snapshot();await editor.locator('li p').click();await page.keyboard.press('End');await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.keyboard.insertText('Outside list');await expect(editor.locator('td > p')).toHaveText('Outside list');await expect(editor.locator('li')).toHaveCount(1);await editor.press('Control+Enter');expect((await d.snapshot()).blocks.map(b=>b.uuid)).toEqual(before.blocks.map(b=>b.uuid));
});
test('RBT16 pointer range selection spans cells without changing graph state',async({page})=>{
 const{d,editor}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));const before=await d.snapshot(),first=await editor.locator('td').first().boundingBox(),last=await editor.locator('td').last().boundingBox();await page.mouse.move(first!.x+first!.width/2,first!.y+first!.height/2);await page.mouse.down();await page.mouse.move(last!.x+last!.width/2,last!.y+last!.height/2,{steps:8});await page.mouse.up();await expect(editor.locator('.selectedCell')).toHaveCount(4);expect((await d.snapshot()).revision).toBe(before.revision);
});
for(const source of ['excel','sheets'])test(`RBT13 RBT15 ${source} style HTML clipboard retains cells and safe header semantics`,async({page})=>{
 const html=readFileSync(`tests/fixtures/editor/rich-tables/${source}-style.html`,'utf8'),{d,id,editor}=await seed(page);await editor.press('Control+End');await paste(editor,'Spreadsheet',html);await expect(editor.locator('table')).toHaveCount(1);expect(await page.evaluate(()=>Reflect.get(window,'rbtClipboardExecuted'))).toBeUndefined();await expect(editor.locator('[onclick],script')).toHaveCount(0);
 if(source==='excel'){await expect(editor.locator('tr')).toHaveCount(3);await expect(editor.locator('td')).toHaveText(['Alpha','42','','','','']);await expect(editor.locator('strong')).toHaveText('42');}else{await expect(editor.locator('th[scope=row]')).toHaveCount(2);}
 await editor.press('Control+Enter');await awaitSaved(page);const saved=parseRichDocument((await d.snapshot()).blocks.find(b=>b.uuid===id)?.document),table=saved.content.find(n=>n.type==='table');if(source==='sheets'){expect(table?.type==='table'?table.content.map(row=>row.type):[]).toEqual(['tableRow','tableRow']);expect(table?.type==='table'?table.content.map(row=>row.content[0]?.attrs?.header):[]).toEqual([true,true]);}
});
test('RBT12 clearing a range returns the caret into its existing first paragraph',async({page})=>{
 const{editor,host}=await seed(page,documentOf([paragraph('Intro'),table(),paragraph('Tail')]));await editor.locator('td p').first().click();await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();await page.keyboard.press('Escape');expect(await editor.evaluate(element=>{const node=getSelection()?.anchorNode,holder=node instanceof Element?node:node?.parentElement;return !!holder?.closest('p')&&element.contains(holder);})).toBe(true);await page.keyboard.insertText('X');await expect(editor.locator('td').first().locator('p')).toHaveCount(1);await expect(editor.locator('td').first()).toHaveText('XR0C0');
});
for(const context of ['journal','event'])test(`RBT18 RBT19 browser ${context} table controls and save use the shared block owner`,async({page})=>{
 const d=new ProjectJournalDriver(page);await d.go('/');let id:string,path:string;
 if(context==='event'){const event=await d.capture('note');id=event.body;path=`/events/${event.uuid}`;}else{const root=(await d.legacy({kind:'journal.open',date:'2043-07-09'})).focus!;id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;path='/journal/2043-07-09';}
 await d.legacy({kind:'block.content.set',uuid:id,document:documentOf([paragraph('Intro'),createRichTable({rows:2,columns:2,headers:'both'}),paragraph('Tail')])});await d.go(path);const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('[contenteditable=true]');await editor.locator('td p').click();await menu(page);await groupedControl(host,'button',{name:'Строка ниже',exact:true}).click();await page.keyboard.insertText('Shared owner');await editor.press('Control+Enter');await awaitSaved(page);await page.reload();await expect(host.locator('.rich-readonly tr')).toHaveCount(3);await expect(host.locator('.rich-readonly')).toContainText('Shared owner');
});
for(const route of ['paste','tab','native-delete','cut','clear','article','explicit-tsv','literal'])test(`RBT21 saved ${route} isolates preceding unsaved typing`,async({page})=>{
 await page.addInitScript(()=>{const original=window.setTimeout.bind(window);window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===700?20000:delay,...args)) as typeof window.setTimeout;});
 const initial=documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]),{d,id,editor,host}=await seed(page,initial),before=await d.snapshot();
 await editor.locator(':scope > p').first().click();await page.keyboard.press('End');await page.keyboard.insertText('X');await expect(editor.locator(':scope > p').first()).toHaveText('IntroX');expect((await d.snapshot()).revision).toBe(before.revision);
 if(['article','explicit-tsv'].includes(route)){
  await editor.locator(':scope > p').last().click();await page.keyboard.press('End');
  if(route==='explicit-tsv'){await menu(page);await groupedControl(host,'button',{name:'Вставить таблицу из буфера',exact:true}).click();await paste(editor,'A\tB');}
  else await paste(editor,'Article','<table><tr><td>Article</td></tr></table>');
  await expect(editor.locator('table')).toHaveCount(2);
 }else{
  await editor.locator('td p').last().click();
  if(route==='paste')await paste(editor,'A\tB');
  else if(route==='tab')await page.keyboard.press('Tab');
  else if(route==='literal')await paste(editor,'Literal','',true);
  else{await menu(page);await groupedControl(host,'button',{name:'Выделить ячейку',exact:true}).click();if(route==='native-delete'){await editor.press('Backspace');await expect(editor.locator('table')).toHaveCount(0);}else if(route==='clear'){await groupedControl(host,'button',{name:'Очистить ячейки',exact:true}).click();await expect(editor.locator('td')).toHaveText('');}else{await editor.evaluate(element=>element.dispatchEvent(new ClipboardEvent('cut',{clipboardData:new DataTransfer(),bubbles:true,cancelable:true})));await expect(editor.locator('td')).toHaveText('');}}
 }
 await editor.press('Control+Enter');await awaitSaved(page);expect((await d.snapshot()).revision).toBe(before.revision+2);
 await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await awaitSaved(page);
 const expected=parseRichDocument(documentOf([paragraph('IntroX'),table(1,1),paragraph('Tail')]));await expect.poll(async()=>semantics((await d.snapshot()).blocks.find(block=>block.uuid===id)?.document)).toEqual(semantics(expected));
});
test('RBT11 RBT21 final-cell Tab in an untouched table saves one row append',async({page})=>{
 const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')])),before=await d.snapshot();await editor.locator('td p').click();await page.keyboard.press('Tab');await expect(editor.locator('tr')).toHaveCount(2);await editor.press('Control+Enter');await awaitSaved(page);const saved=await d.snapshot(),node=parseRichDocument(saved.blocks.find(block=>block.uuid===id)?.document).content.find(node=>node.type==='table');expect(node?.type==='table'?node.content.length:0).toBe(2);expect(saved.revision).toBe(before.revision+1);
});
test('RBT15 RBT21 rejected table paste creates no predecessor or extra saved history',async({page})=>{
 await page.addInitScript(()=>{const original=window.setTimeout.bind(window);window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===700?20000:delay,...args)) as typeof window.setTimeout;});const initial=documentOf([paragraph('Intro'),table(1,1),paragraph('Tail')]),{d,id,editor,host}=await seed(page,initial),before=await d.snapshot();await editor.locator(':scope > p').first().click();await page.keyboard.press('End');await page.keyboard.insertText('X');await editor.locator('td p').click();await paste(editor,'A\tB\nC');await expect(groupedControl(host,'alert')).toContainText('прямоуголь');await editor.press('Control+Enter');await awaitSaved(page);expect((await d.snapshot()).revision).toBe(before.revision+1);await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await awaitSaved(page);expect(semantics((await d.snapshot()).blocks.find(block=>block.uuid===id)?.document)).toEqual(semantics(parseRichDocument(initial)));
});
for(const direction of ['before','after'])test(`RBT11 RBT19 RBT21 ${direction} table exit creates safe text beside a legacy atom and supports local and saved Undo`,async({page})=>{
 await page.addInitScript(()=>{const original=window.setTimeout.bind(window);window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===700?20000:delay,...args)) as typeof window.setTimeout;});const legacy={type:'columns',content:[{type:'column',content:[paragraph('Keep left')]},{type:'column',content:[paragraph('Keep right')]}]},initial=documentOf(direction==='before'?[legacy,table(1,1),paragraph('Tail')]:[paragraph('Intro'),table(1,1),legacy]),{d,id,editor,host}=await seed(page,initial),before=await d.snapshot();
 const initialParagraphs=await editor.locator(':scope > p').count();const exit=async()=>{await editor.locator('td p').click();if(direction==='before')await page.keyboard.press('Shift+Tab');else{await menu(page);await groupedControl(host,'button',{name:'После таблицы',exact:true}).click();}await expect(editor.locator(':scope > p')).toHaveCount(initialParagraphs+1);expect(await editor.evaluate((element,direction)=>{const node=getSelection()?.anchorNode,holder=node instanceof Element?node:node?.parentElement,p=holder?.closest('p');return p?.parentElement===element&&(direction==='before'?p.previousElementSibling:p.nextElementSibling)?.hasAttribute('data-section-fallback');},direction)).toBe(true);};
 await exit();await page.keyboard.press('Control+z');await expect(editor.locator(':scope > p')).toHaveCount(initialParagraphs);expect((await d.snapshot()).revision).toBe(before.revision);await editor.press('Control+Enter');await awaitSaved(page);expect((await d.snapshot()).revision).toBe(before.revision);await host.locator('.rich-readonly td p').click();await exit();await page.keyboard.insertText('Safe');await expect(editor.locator('[data-section-fallback]')).toContainText('Keep left');await editor.press('Control+Enter');await awaitSaved(page);const saved=await d.snapshot();expect(saved.revision).toBe(before.revision+1);expect(parseRichDocument(saved.blocks.find(block=>block.uuid===id)?.document).content.find(node=>node.type==='columns')).toEqual(legacy);await groupedControl(page,'button',{name:'↶ Отменить',exact:true}).click();await awaitSaved(page);expect(semantics((await d.snapshot()).blocks.find(block=>block.uuid===id)?.document)).toEqual(semantics(parseRichDocument(initial)));
});
const legacyGeometryData:unknown=JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/legacy-geometry.json','utf8'));
if(!Array.isArray(legacyGeometryData))throw Error('Invalid legacy geometry corpus');
for(const value of legacyGeometryData){if(!value||typeof value!=='object'||!('name'in value)||typeof value.name!=='string'||!('safe'in value)||typeof value.safe!=='boolean'||!('table'in value))throw Error('Invalid legacy table case');const legacy=parseRichDocument(documentOf([value.table])).content[0];if(legacy?.type!=='table')throw Error('Missing legacy table');const{name,safe}=value;
 test(`RBT04 RBT08 native editing preserves ${name} legacy geometry while neighboring content remains editable`,async({page})=>{
  const{d,id,editor}=await seed(page,documentOf([paragraph('Intro'),legacy,paragraph('Between'),table(1,1),paragraph('Tail')])),before=await d.snapshot();await expect(editor.locator('table')).toHaveCount(safe?2:1);
  if(safe){await editor.locator('table').first().locator('td p').first().click();await page.keyboard.press('End');await page.keyboard.insertText('!');}else await expect(editor.locator('[data-rich-table-opaque]')).toContainText('только для чтения');
  await editor.locator('table').last().locator('td p').click();await page.keyboard.press('End');await page.keyboard.insertText('Neighbor');await editor.press('Control+Enter');await awaitSaved(page);const saved=await d.snapshot(),document=parseRichDocument(saved.blocks.find(block=>block.uuid===id)?.document),expected=safe?JSON.parse(JSON.stringify(legacy).replace('"text":"A"','"text":"A!"')) as unknown:legacy;expect(document.content.find(node=>node.type==='table')).toEqual(expected);expect(saved.blocks.map(({uuid,parent,page,order})=>({uuid,parent,page,order}))).toEqual(before.blocks.map(({uuid,parent,page,order})=>({uuid,parent,page,order})));await page.reload();await expect(page.locator(`[data-block="${id}"] table`)).toHaveCount(2);
 });
}
test('RBT04 RBT26 heading-first legacy list survives actual profile paste and a neighboring cell edit',async({page})=>{
 const input=parseRichDocument(documentOf([{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'heading',attrs:{style:{fontSize:20}},content:[{type:'text',text:'Keep heading'}]}]}]}]}]},{type:'tableRow',content:[{type:'tableCell',content:[paragraph('Editable')]}]}]}])),source=input.content[0];if(source?.type!=='table')throw Error('Invalid legacy list table');const{d,id,editor,host}=await seed(page);await editor.press('Control+End');await paste(editor,'Keep heading',richTableHTML(source));await expect(editor.locator('table')).toHaveCount(1);await expect(editor.locator('[data-rich-table-opaque]')).toContainText('Keep heading');await editor.locator('td p').last().click();await page.keyboard.press('End');await page.keyboard.insertText('!');await editor.press('Control+Enter');await awaitSaved(page);const table=parseRichDocument((await d.snapshot()).blocks.find(block=>block.uuid===id)?.document).content.find(node=>node.type==='table');expect(table).toEqual(JSON.parse(JSON.stringify(source).replace('"text":"Editable"','"text":"Editable!"')) as unknown);await expect(host.locator('.rich-readonly ol')).toHaveAttribute('start','3');await expect(host.locator('.rich-readonly h3')).toHaveText('Keep heading');
});


// Keep the original keyboard-only focus/revision assertions through the grouped layout.
async function insertionByKeyboard(page:Page,host:ReturnType<Page['locator']>){
 await page.keyboard.press('Alt+F10');await expect(host.getByRole('button',{name:'Таблица',exact:true})).toBeFocused();
 await page.keyboard.press('Escape');await page.keyboard.press('Shift+Tab');await expect(host.getByRole('button',{name:'Вставка',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');await page.keyboard.press('Tab');
}
async function cellsByKeyboard(page:Page,host:ReturnType<Page['locator']>){
 await page.keyboard.press('Escape');await page.keyboard.press('Tab');await expect(host.getByRole('button',{name:'Таблица',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');for(let i=0;i<3;i++)await page.keyboard.press('Tab');await expect(host.getByRole('button',{name:'Ячейки',exact:true})).toBeFocused();await page.keyboard.press('Enter');
}
