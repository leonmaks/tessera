import {it,expect} from 'vitest';
import {expect as browserExpect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {z} from 'zod';
import {installKeyboardTableMenuSchedule,tableMenuScheduleStateSchema,type TableMenuScheduleFixture} from '../support/table-toolbar-keyboard-race.js';
import {createRichTable} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd} from '../support/project-journal-ui.js';
import {groupedControl} from '../support/editor-menu.js';
const fixture=z.strictObject({values:z.array(z.tuple([z.string(),z.string()])).length(2),initialCoordinates:z.array(z.string()).length(2),grownCoordinates:z.array(z.string()).length(3),sortedKeys:z.array(z.string()).length(2)}).parse(JSON.parse(readFileSync('tests/fixtures/editor/table-view-coordinate-options.json','utf8')));
const keyboardSchedule=z.strictObject({ordinal:z.number().int().positive(),releaseAfterMs:z.number().int().positive()}).parse(JSON.parse(readFileSync('tests/fixtures/editor/table-toolbar-keyboard-race.json','utf8')));
async function coordinateChoiceScenario(schedule?:TableMenuScheduleFixture){
 const env=await openProjectJournalBdd();
 try{
  const{page,driver:d}=env;if(schedule)await page.addInitScript(installKeyboardTableMenuSchedule,schedule);await d.go('/');const root=(await d.legacy({kind:'page.create',title:'Coordinate options regression'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!,base=createRichTable({rows:2,columns:2,headers:'none'}),table={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>({...cell,content:[{type:'paragraph',content:[{type:'text',text:fixture.values[r]![c]!}]}]}))}))};
  await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Intro'}]},table]}});await d.go(`/pages/${root}`);
  const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('.rich-block[contenteditable=true]'),panel=page.locator(`[data-table-owner-block="${id}"]`);await page.locator(`[data-testid=block-row][data-uuid="${id}"] table`).first().hover({position:{x:5,y:5}});await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');
  const choices=async(name:string)=>{if(!await panel.getByRole('dialog').count()){await editor.locator('td p').first().hover();await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');}await panel.getByRole('button',{name:name==='Столбец сортировки'?'Сортировка':name==='Столбец фильтра 1'?'Фильтры':'Видимость',exact:true}).click();return panel.getByLabel(name,{exact:true}).locator('option').evaluateAll(options=>options.map(option=>option.getAttribute('value')));};
  const check=async(rows:readonly string[],columns:readonly string[])=>{await browserExpect.poll(()=>choices('Скрыть строку')).toEqual(rows);for(const name of['Столбец сортировки','Столбец фильтра 1','Скрыть столбец'])await browserExpect.poll(()=>choices(name)).toEqual(columns);};
  await check(fixture.initialCoordinates,fixture.initialCoordinates);await panel.getByRole('button',{name:'Сортировка',exact:true}).click();await panel.getByRole('button',{name:'Сортировать по возрастанию',exact:true}).click();await browserExpect(editor.locator('tr > td:first-child p')).toHaveText(fixture.sortedKeys);await check(fixture.initialCoordinates,fixture.initialCoordinates);
  const action=async(name:string,row:number,column:number)=>{await editor.locator('tr').nth(row).locator('td p').nth(column).click();await editor.press('Alt+F10');await browserExpect(host.locator('[data-editor-menu-group="Таблица"] > button')).toHaveAttribute('aria-expanded','true');await browserExpect(host.getByRole('dialog',{name:'Таблица',exact:true})).toBeVisible();await groupedControl(host,'button',{name,exact:true}).click();};
  await action('Строка ниже',0,0);await check(fixture.grownCoordinates,fixture.initialCoordinates);await action('Столбец справа',1,0);await check(fixture.grownCoordinates,fixture.grownCoordinates);
  await action('Удалить столбец',1,1);await check(fixture.grownCoordinates,fixture.initialCoordinates);await action('Удалить строку',1,0);await check(fixture.initialCoordinates,fixture.initialCoordinates);
  expect(await editor.locator('tr > td:first-child p').allTextContents()).toEqual(fixture.sortedKeys);
  if(schedule){const state=tableMenuScheduleStateSchema.parse(await page.evaluate(()=>Reflect.get(window,'__tesseraMenuSchedule')));expect(state.keyboardEvents).toBe(4);expect(state.held).toBe(1);expect(state.executed).toBe(1);expect(state.cancelled).toBe(0);expect(state.releasedBy).toBe('deadline');expect(state.trustedTableClicks).toBe(0);expect(state.order).toEqual(['held','release:deadline','executed']);}
 }finally{await env.close();await closeProjectJournalBdd();}
}
it('CEM07 personal-view numeric choices retain values after sort and update for growth and shrink of both axes',()=>coordinateChoiceScenario(),30000);
it('CEM10 delayed keyboard menu opening cannot race a pointer toggle during CEM07',()=>coordinateChoiceScenario(keyboardSchedule),30000);
