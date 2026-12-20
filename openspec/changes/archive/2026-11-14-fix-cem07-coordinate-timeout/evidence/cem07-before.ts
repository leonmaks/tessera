import {it,expect} from 'vitest';
import {expect as browserExpect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {z} from 'zod';
import {createRichTable} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd} from '../support/project-journal-ui.js';
import {groupedControl} from '../support/editor-menu.js';
const fixture=z.strictObject({values:z.array(z.tuple([z.string(),z.string()])).length(2),initialCoordinates:z.array(z.string()).length(2),grownCoordinates:z.array(z.string()).length(3),sortedKeys:z.array(z.string()).length(2)}).parse(JSON.parse(readFileSync('tests/fixtures/editor/table-view-coordinate-options.json','utf8')));
it('CEM07 personal-view numeric choices retain values after sort and update for growth and shrink of both axes',async()=>{
 const env=await openProjectJournalBdd();
 try{
  const{page,driver:d}=env;await d.go('/');const root=(await d.legacy({kind:'page.create',title:'Coordinate options regression'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!,base=createRichTable({rows:2,columns:2,headers:'none'}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:fixture.values[r]![c]!}]}]}))}))};
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Intro'}]},table]}});await d.go(`/pages/${root}`);
  const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('.rich-block[contenteditable=true]'),panel=host.getByRole('group',{name:'Личный вид таблицы 1',exact:true});await panel.locator('summary').click();
  const choices=(name:string)=>panel.getByLabel(name,{exact:true}).locator('option').evaluateAll(options=>options.map(option=>option.getAttribute('value')));
  const check=async(rows:readonly string[],columns:readonly string[])=>{await browserExpect.poll(()=>choices('Скрыть строку')).toEqual(rows);for(const name of['Столбец сортировки','Столбец фильтра 1','Скрыть столбец'])await browserExpect.poll(()=>choices(name)).toEqual(columns);};
  await check(fixture.initialCoordinates,fixture.initialCoordinates);await panel.getByRole('button',{name:'Сортировать по возрастанию',exact:true}).click();await browserExpect(editor.locator('tr > td:first-child p')).toHaveText(fixture.sortedKeys);await check(fixture.initialCoordinates,fixture.initialCoordinates);
  const action=async(name:string,row:number,column:number)=>{await editor.locator('tr').nth(row).locator('td p').nth(column).click();await editor.press('Alt+F10');await groupedControl(host,'button',{name,exact:true}).click();};
  await action('Строка ниже',0,0);await check(fixture.grownCoordinates,fixture.initialCoordinates);await action('Столбец справа',1,0);await check(fixture.grownCoordinates,fixture.grownCoordinates);
  await action('Удалить столбец',1,1);await check(fixture.grownCoordinates,fixture.initialCoordinates);await action('Удалить строку',1,0);await check(fixture.initialCoordinates,fixture.initialCoordinates);
  expect(await editor.locator('tr > td:first-child p').allTextContents()).toEqual(fixture.sortedKeys);
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
