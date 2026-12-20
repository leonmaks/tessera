import {it,expect} from 'vitest';
import {parseRichTableTSV,serializeRichTableTSV} from '../../packages/editor-ui/src/rich-table-clipboard.js';
import {readFileSync} from 'node:fs';
import {richTableHTML,parseRichDocument} from '@tessera-ts/domain';

it('RBT13 retains trailing empty cells and explicit empty rows in a rectangular TSV grid',()=>{
 expect(parseRichTableTSV('A\tB\t\r\n\t\t\r\n')).toEqual([['A','B',''],['','','']]);
 expect(parseRichTableTSV('A\t')).toEqual([['A','']]);
});
it('RBT13 quoted tabs multiline fields and escaped quotes round-trip exactly',()=>{
 const grid=[['A\tB','One\nTwo','say "hi"'],['','','']];
 expect(parseRichTableTSV(serializeRichTableTSV(grid))).toEqual(grid);
});
it('RBT13 regression: a terminal empty one-column row survives serialize and parse',()=>{
 const grid=parseRichTableTSV(readFileSync('tests/fixtures/editor/rich-tables/trailing-empty-one-column.tsv','utf8'));
 expect(grid).toEqual([['A'],['']]);expect(parseRichTableTSV(serializeRichTableTSV(grid))).toEqual(grid);
});
it('RBT15 rejects ragged malformed and oversized clipboard data before an edit',()=>{
 for(const input of ['A\tB\nC','"unterminated','"closed"junk\tB'])expect(()=>parseRichTableTSV(input)).toThrow();
 expect(()=>parseRichTableTSV('x'.repeat(1_000_001))).toThrow();
 expect(()=>parseRichTableTSV(Array.from({length:101},()=>['A','B'].join('\t')).join('\n'))).toThrow();
});
it('RBT28 RBT29 a one-cell parser result retains literal content without inventing cells',()=>{
 expect(parseRichTableTSV('**literal**')).toEqual([['**literal**']]);
 expect(parseRichTableTSV('')).toEqual([['']]);
});
it('RBT15 HTML clipboard limits count logical spanned columns and rows and reject ragged geometry',async()=>{
 const{openProjectJournalBdd,closeProjectJournalBdd}=await import('../support/project-journal-ui.js'),env=await openProjectJournalBdd();
 try{const{driver:d,page}=env;await d.go('/');const root=(await d.legacy({kind:'page.create',title:'Logical clipboard limits'})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Original'})).focus!;await d.go(`/pages/${root}`);await page.locator(`[data-block="${id}"]`).click();const editor=page.locator(`[data-block="${id}"][contenteditable=true]`);await editor.press('Control+End');const before=await d.snapshot();
  const fixtures:unknown=JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/legacy-geometry.json','utf8'));if(!Array.isArray(fixtures)||!fixtures[0]||typeof fixtures[0]!=='object'||!('table'in fixtures[0]))throw Error('Invalid profile fixture');const profile=parseRichDocument({type:'doc',schema:1,content:[fixtures[0].table]}).content[0];if(profile?.type!=='table')throw Error('Missing profile fixture');
  for(const[html,reason]of [['<table><tr><td colspan="51">Wide</td></tr></table>','50'],['<table><tr><td rowspan="101">Tall</td></tr></table>','100'],['<table><tr><td>A</td><td>B</td></tr><tr><td>C</td></tr></table>','прямоуголь'],['<table><tr><td>'+ 'x'.repeat(200001)+'</td></tr></table>','200000'],[richTableHTML(profile),'прямоуголь']]){
   await editor.evaluate((element,html)=>{const data=new DataTransfer();data.setData('text/html',html);data.setData('text/plain','Table');element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));},html!);const alert=page.getByRole('alert');await alert.waitFor({state:'visible',timeout:1500});expect(await alert.textContent()).toContain(reason);expect(await editor.locator('table').count()).toBe(0);expect(await editor.textContent()).toBe('Original');expect((await d.snapshot()).revision).toBe(before.revision);
  }
  await editor.evaluate(element=>{const data=new DataTransfer();data.setData('text/html','<table><tr><td>A</td><td>B</td></tr></table>');element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));});
  await editor.locator('td').first().click();const draft=await editor.innerHTML();
  await editor.evaluate(element=>{const data=new DataTransfer();data.setData('text/plain','x'.repeat(200001)+'\tB');element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));});
  expect(await page.getByRole('alert').textContent()).toContain('200000');expect(await editor.innerHTML()).toBe(draft);
 }finally{await env.close();await closeProjectJournalBdd();}
},30000);
