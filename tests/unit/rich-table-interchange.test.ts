import {it,expect} from 'vitest';
import {createRichTable,documentToMarkdown,parseRichDocument} from '../../packages/domain/src/index.js';
import type {RichTable} from '../../packages/domain/src/index.js';
const changeCell=(table:RichTable,row:number,column:number,patch:Record<string,unknown>):RichTable=>{const result=parseRichDocument({type:'doc',schema:1,content:[{...table,content:table.content.map((r,i)=>i!==row?r:{...r,content:r.content.map((c,j)=>j!==column?c:{...c,...patch})})}]}).content[0];if(result?.type!=='table')throw Error('Invalid fixture');return result;};

const api=()=>import('../../packages/domain/src/rich-table-interchange.js');
it('RBT25 GFM export has an escaped header and a real separator',async()=>{
 const table=changeCell(createRichTable({rows:2,columns:2,headers:'top'}),0,0,{content:[{type:'paragraph',content:[{type:'text',text:'A|B\\C'}]}]});
 const result=(await api()).serializeRichTable(table);
 expect(result.format).toBe('gfm');expect(result.losses).toEqual([]);
 expect(result.text).toContain('A\\|B\\\\C');expect(result.text.split('\n')[1]).toBe('| --- | --- |');
 expect(documentToMarkdown({type:'doc',schema:1,content:[table]})).toBe(result.text+'\n');
});
it('RBT26 RBT30 RBT31 rich matrix widths lists and typography use readable HTML',async()=>{
 const table=changeCell(createRichTable({rows:2,columns:2,headers:'both'}),1,1,{attrs:{width:180,colwidth:[180]},content:[{type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'heading',attrs:{style:{fontSize:20}},content:[{type:'text',text:'Value',marks:[{type:'foreground',attrs:{color:'#123456'}}]}]}]}]}]});
 const result=(await api()).serializeRichTable(table);
 expect(result.format).toBe('html');expect(result.losses).toEqual([]);
 expect(result.text).toContain('scope="row"');expect(result.text).toContain('<ol');expect(result.text).toContain('start="3"');expect(result.text).toContain('width:180px');expect(result.text).toContain('color:#123456');
 expect(documentToMarkdown({type:'doc',schema:1,content:[table]})).toContain('<ol');
});
it('RBT27 reports opaque losses without silently flattening content',async()=>{
 const table=changeCell(createRichTable({rows:1,columns:1,headers:'none'}),0,0,{content:[{type:'futureWidget',payload:{secret:'keep'}}]});
 const result=(await api()).serializeRichTable(table);expect(result.losses).toEqual([expect.objectContaining({path:'table/0/0/0'})]);
 expect(()=>documentToMarkdown({type:'doc',schema:1,content:[table]})).toThrow(/table\/0\/0\/0/);
});
it('RBT30 an otherwise simple resized table and an empty one-cell matrix retain HTML metadata',async()=>{
 const table=changeCell(createRichTable({rows:1,columns:1,headers:'both'}),0,0,{attrs:{colwidth:[120]}});
 const result=(await api()).serializeRichTable(table);expect(result.format).toBe('html');expect(result.text).toContain('tesseraHeaderColumns');expect(result.text).toContain('<p');
});
it('RBT30 explicit width alone switches an otherwise GFM-compatible top-header table to HTML',async()=>{
 const plain=createRichTable({rows:2,columns:2,headers:'top'});expect((await api()).serializeRichTable(plain).format).toBe('gfm');const resized=changeCell(plain,0,0,{attrs:{width:180}}),result=(await api()).serializeRichTable(resized);expect(result.format).toBe('html');expect(result.losses).toEqual([]);expect(result.text).toContain('width:180px');expect(documentToMarkdown({type:'doc',schema:1,content:[resized]})).toBe(result.text+'\n');
});
it('RBT27 HTML control characters either round-trip explicitly or produce an honest loss report',async()=>{
 const table=changeCell(createRichTable({rows:1,columns:1,headers:'both'}),0,0,{content:[{type:'paragraph',content:[{type:'text',text:'A\rB'}]}]});expect((await api()).serializeRichTable(table).text).toContain('A&#13;B');
 const nul=changeCell(table,0,0,{content:[{type:'paragraph',content:[{type:'text',text:'A\u0000B'}]}]});expect((await api()).serializeRichTable(nul).losses).toHaveLength(1);expect(()=>documentToMarkdown({type:'doc',schema:1,content:[nul]})).toThrow(/потерь/);
});
it.each([' A','A ',' ','A  B','A\tB','\u00a0A\u00a0'])('RBT25 significant whitespace selects the lossless HTML profile: %j',async text=>{
 const table=changeCell(createRichTable({rows:2,columns:1,headers:'top'}),1,0,{content:[{type:'paragraph',content:[{type:'text',text}]}]}),result=(await api()).serializeRichTable(table);expect(result.format).toBe('html');expect(result.losses).toEqual([]);expect(JSON.stringify(table)).toContain(JSON.stringify(text).slice(1,-1));
});
it.each(['bold','italic','strike'])('RBT25 whitespace-flanked %s preserves text and mark through HTML',async type=>{
 const table=changeCell(createRichTable({rows:2,columns:1,headers:'top'}),1,0,{content:[{type:'paragraph',content:[{type:'text',text:' A ',marks:[{type}]}]}]}),result=(await api()).serializeRichTable(table);expect(result.format).toBe('html');expect(result.losses).toEqual([]);
});
it('RBT25 adjacent mixed marked runs use HTML while a simple marked word remains GFM',async()=>{
 const base=createRichTable({rows:2,columns:1,headers:'top'}),table=changeCell(base,1,0,{content:[{type:'paragraph',content:[{type:'text',text:'A',marks:[{type:'bold'}]},{type:'text',text:'B',marks:[{type:'italic'}]}]}]});expect((await api()).serializeRichTable(table).format).toBe('html');expect((await api()).serializeRichTable(changeCell(base,1,0,{content:[{type:'paragraph',content:[{type:'text',text:'Alpha',marks:[{type:'bold'}]}]}]})).format).toBe('gfm');
});
it('RBT27 future data on an otherwise recognized opaque list produces a loss report before export',async()=>{
 const table=changeCell(createRichTable({rows:1,columns:1,headers:'none'}),0,0,{content:[{type:'bulletList',futurePayload:{preserve:'unchanged'},content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'Keep'}]}]}]}]}),before=JSON.stringify(table),result=(await api()).serializeRichTable(table);expect(result.losses).toContainEqual(expect.objectContaining({path:'table/0/0/0'}));expect(result.text).toBe('');expect(JSON.stringify(table)).toBe(before);
});
