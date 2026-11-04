import {expect,it} from 'vitest';
import {parseRichDocument,richDocumentToString,canonicalDocumentToEditor,editorDocumentToCanonical} from '@tessera-ts/domain';
const section=(level?:unknown)=>({type:'details',content:[{type:'detailsSummary',...(level===undefined?{}:{attrs:{level}}),content:[{type:'text',text:'Title'}]},{type:'detailsContent',content:[{type:'paragraph',content:[]}]}]});
it('RES04-08 independent summary levels survive save and editor codec',()=>{
 const input={type:'doc',schema:1,content:[section(2),section(3)]};
 expect(JSON.parse(richDocumentToString(parseRichDocument(input)))).toEqual(input);
 expect(editorDocumentToCanonical(canonicalDocumentToEditor(input))).toEqual(input);
});
it.each([1,2,3,4,5,6])('RES04-08 retains H%i independently',level=>{
 const input={type:'doc',schema:1,content:[section(level),section()]};expect(parseRichDocument(input)).toEqual(input);
});
it('RES04-09 legacy ordinary summary is not rewritten',()=>{
 const input={type:'doc',schema:1,content:[section()]};expect(parseRichDocument(input)).toEqual(input);
});
it.each([0,7,-1,1.5,'2',null])('RES04-13 rejects invalid level %s',level=>{
 expect(()=>parseRichDocument({type:'doc',schema:1,content:[section(level)]})).toThrow();
});
