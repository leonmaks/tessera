import {expect,it} from 'vitest';
import fc from 'fast-check';
import {parseRichDocument,richDocumentToString,canonicalDocumentToEditor,editorDocumentToCanonical,documentToPlainText} from '@tessera-ts/domain';
it('RES04-08 RES01-18 200 bounded independent section titles preserve levels text marks and local open seed',()=>{
 fc.assert(fc.property(fc.array(fc.record({title:fc.string({minLength:1,maxLength:40}),body:fc.string({minLength:1,maxLength:40}),level:fc.integer({min:1,max:6}),open:fc.boolean()}),{minLength:1,maxLength:5}),rows=>{
  const input={type:'doc',schema:1,content:rows.map(r=>({type:'details',attrs:{open:r.open},content:[{type:'detailsSummary',attrs:{level:r.level},content:[{type:'text',text:r.title,marks:[{type:'bold'}]}]},{type:'detailsContent',content:[{type:'paragraph',content:[{type:'text',text:r.body}]}]}]}))};
  const canonical=parseRichDocument(input),before=richDocumentToString(canonical);expect(editorDocumentToCanonical(canonicalDocumentToEditor(canonical))).toEqual(canonical);expect(richDocumentToString(canonical)).toBe(before);for(const r of rows)expect(documentToPlainText(canonical)).toContain(r.body);
 }),{seed:20261104,numRuns:200});
});
