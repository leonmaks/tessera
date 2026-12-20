import {beforeAll,afterAll,it,expect} from 'vitest';
import {chromium,type Browser} from '@playwright/test';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';
import fc from 'fast-check';
import {z} from 'zod';
const fixture=z.strictObject({columns:z.literal(3),values:z.array(z.string()).length(16),sorts:z.literal(8),propertyRuns:z.literal(20),seed:z.literal(20261114)}).parse(JSON.parse(readFileSync('tests/fixtures/editor/table-row-dom-permutation.json','utf8')));
const record=z.strictObject({nativeRowsPreserved:z.boolean(),domRowsPreserved:z.boolean(),contentMatchesRows:z.boolean(),cells:z.number(),keys:z.array(z.string())});
const result=z.strictObject({kind:z.enum(['sort','property']),records:z.array(record),characters:z.number(),newNodes:z.number(),editPublished:z.boolean(),duplicatePublished:z.boolean(),undoRestored:z.boolean()});
let browser:Browser,bundle:string;
beforeAll(async()=>{const built=buildSync({entryPoints:['packages/editor-ui/test/table-row-dom-permutation-browser.ts'],bundle:true,write:false,format:'iife',globalName:'tableRowDOMProbe',platform:'browser',target:'chrome120',logLevel:'silent'}).outputFiles[0];if(!built)throw Error('Missing browser probe bundle');bundle=built.text;browser=await chromium.launch({channel:'msedge',headless:true});},30000);
afterAll(async()=>{await browser?.close();},20000);
async function run(kind:'sort'|'property'){
 const permutations=fc.sample(fc.shuffledSubarray(Array.from({length:16},(_,i)=>i),{minLength:16,maxLength:16}),{seed:fixture.seed,numRuns:fixture.propertyRuns}),page=await browser.newPage();
 try{await page.setContent('<div id="editor"></div>');await page.addScriptTag({content:bundle});const raw:unknown=await page.evaluate(input=>{const api:unknown=Reflect.get(globalThis,'tableRowDOMProbe');if(!api||typeof api!=='object')throw Error('Missing native probe API');const fn:unknown=Reflect.get(api,'run');if(typeof fn!=='function')throw Error('Missing native probe function');return fn(input.fixture,input.permutations,input.kind);},{fixture,permutations,kind});return result.parse(raw);}finally{await page.close();}
}
it('RDP01 sorting and undo move unchanged native rows without rewriting cell content',async()=>{
 const actual=await run('sort');expect(actual.records).toHaveLength(9);for(const [i,record]of actual.records.entries()){expect(record.cells).toBe(51);expect(record.nativeRowsPreserved).toBe(true);expect(record.contentMatchesRows).toBe(true);expect(record.keys).toEqual(i===8||i%2===0?[...fixture.values].sort():fixture.values);expect(record.domRowsPreserved).toBe(true);}expect(actual.characters).toBe(0);expect(actual.newNodes).toBe(0);
},60000);
it('RDP02 seeded row permutations preserve native DOM while duplicate replacement and text edits still reconcile',async()=>{
 const actual=await run('property');expect(actual.records).toHaveLength(20);for(const record of actual.records){expect(record.cells).toBe(51);expect(record.nativeRowsPreserved).toBe(true);expect(record.contentMatchesRows).toBe(true);expect(record.domRowsPreserved).toBe(true);}expect(actual.characters).toBe(0);expect(actual.newNodes).toBe(0);expect(actual.duplicatePublished).toBe(true);expect(actual.editPublished).toBe(true);expect(actual.undoRestored).toBe(true);
},60000);
