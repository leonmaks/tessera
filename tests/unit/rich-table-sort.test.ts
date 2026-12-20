import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createRichTable,parseRichDocument,type RichTable} from '@tessera-ts/domain';
import {sortRichTable,richTableCellText,compareRichTableKeys,assertRichTableViewSupported} from '../../packages/domain/src/rich-table-view.js';
const fixture=(values:readonly string[],headers:'none'|'both'='none'):RichTable=>{const t=createRichTable({rows:values.length,columns:2,headers});return{...t,content:t.content.map((r,i)=>({...r,content:r.content.map((c,j)=>({...c,content:[{type:'paragraph',content:[{type:'text',text:j?`payload-${i}`:values[i]!,marks:[{type:'bold'}]}]}]}))}))};};
const corpus:unknown=JSON.parse(readFileSync('tests/fixtures/editor/rich-table-views/sort-regressions.json','utf8'));if(!Array.isArray(corpus))throw Error('Invalid sort corpus');
for(const entry of corpus){if(!entry||typeof entry!=='object'||!('name'in entry)||!('values'in entry)||!Array.isArray(entry.values)||!entry.values.every((v:unknown)=>typeof v==='string')||!('mode'in entry)||!['number','date'].includes(String(entry.mode))||!('direction'in entry)||!['asc','desc'].includes(String(entry.direction))||!('expected'in entry))throw Error('Invalid sort regression');it(`RTS205 permanent ${String(entry.name)}`,()=>expect(sortRichTable(fixture(entry.values as string[]),0,entry.mode as 'number'|'date',entry.direction as 'asc'|'desc').permutation).toEqual(entry.expected));}
it('RTS201 RTS202 stable sorting moves complete rows, preserves headers, ties, widths and input',()=>{
 const t=fixture(['Header','b','a','a',''], 'both'),before=JSON.stringify(t),result=sortRichTable(t,0,'text','asc');expect(result.permutation).toEqual([0,2,3,1,4]);expect(result.table.content.map(r=>r.content[1])).toEqual(result.permutation.map(i=>t.content[i]!.content[1]));expect(sortRichTable(t,0,'text','desc').permutation).toEqual([0,1,2,3,4]);expect(JSON.stringify(t)).toBe(before);expect(result.table.content[0]).toBe(t.content[0]);
});
it('RTS203 no-op sort returns the original immutable table',()=>{const t=fixture(['a','b','']);const r=sortRichTable(t,0,'text','asc');expect(r.changed).toBe(false);expect(r.table).toBe(t);});
it('RTS204 semantic keys retain paragraph, heading, list and break boundaries and ignore marks',()=>{
 expect(richTableCellText({type:'tableCell',content:[{type:'heading',content:[{type:'text',text:'A',marks:[{type:'bold'}]},{type:'hardBreak'},{type:'text',text:'B'}]},{type:'orderedList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'C'}]}]},{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'D'}]}]}]}]})).toBe('A\nB\nC\nD');
 expect(sortRichTable(fixture([' Я ','ё','е','Е','','  ']),0,'text','asc').permutation).toEqual([1,2,3,0,4,5]);
});
it('RTS205 exact decimals and Gregorian dates sort without precision loss and reject invalid input atomically',()=>{
 expect(sortRichTable(fixture(['9007199254740993','9007199254740992','-1.50','-1.5','0','']),0,'number','asc').permutation).toEqual([2,3,4,1,0,5]);expect(compareRichTableKeys('-0','0.000','number','desc')).toBe(0);
 expect(sortRichTable(fixture(['2024-02-29','2023-12-31','']),0,'date','asc').permutation).toEqual([1,0,2]);
 for(const [mode,value]of[['number','1,000'],['number','1e3'],['number','Infinity'],['date','2023-02-29'],['date','2024-13-01']]as const){const t=fixture(['',value]),before=JSON.stringify(t);expect(()=>sortRichTable(t,0,mode,'asc')).toThrow(/строк|ячейк/);expect(JSON.stringify(t)).toBe(before);}
});
it('RTS227 opaque, merged and unsupported list shapes are rejected without rewriting',()=>{
 for(const value of[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',attrs:{colspan:2},content:[{type:'paragraph',content:[]}]}]}]},{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'future',payload:17}]}]}]}]){const t=parseRichDocument({type:'doc',schema:1,content:[value]}).content[0];expect(()=>assertRichTableViewSupported(t)).toThrow();}
});
it('RTS227 shallow-frozen external inputs cannot bypass validation after a nested mutation',()=>{
 const base=fixture(['b','a']),cell={...base.content[0]!.content[0]!,attrs:{colspan:1}},table=Object.freeze({...base,content:[{...base.content[0]!,content:[cell,base.content[0]!.content[1]!]},base.content[1]!]});assertRichTableViewSupported(table);cell.attrs.colspan=2;expect(()=>assertRichTableViewSupported(table)).toThrow();expect(()=>sortRichTable(table,0,'text','asc')).toThrow();
});
it('RTS227 frozen accessor inputs cannot forge an immutable validation proof',()=>{
 const freeze=<T>(v:T):T=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;},valid=freeze(fixture(['b','a'])),invalid=freeze({...valid,content:valid.content.map((r,i)=>i? r:{...r,content:r.content.map((c,j)=>j?c:{...c,attrs:{colspan:2}})})});let content=valid.content;const candidate=Object.freeze({type:'table',get content(){return content;}});assertRichTableViewSupported(candidate);content=invalid.content;expect(()=>assertRichTableViewSupported(candidate)).toThrow();
});
