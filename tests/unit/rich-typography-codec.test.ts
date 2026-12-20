import {it,expect} from 'vitest';
import {parseRichDocument,canonicalDocumentToEditor,editorDocumentToCanonical,richHeadingLevel,documentToHtml} from '@tessera-ts/domain';
const text={type:'text',text:'Alpha'};
it('RTY04 retains semantic H2 while its explicit visible size is sixteen',()=>{
 const input={type:'doc',schema:1,content:[{type:'heading',attrs:{style:{fontSize:24,fontSizeOverride:16,fontFamily:'serif'}},content:[text]}]};
 const doc=parseRichDocument(input);const native=canonicalDocumentToEditor(doc) as {content:{attrs:{level:number}}[]};expect(native.content[0]!.attrs.level).toBe(2);expect(richHeadingLevel(24)).toBe(2);expect(parseRichDocument(editorDocumentToCanonical(native))).toEqual(doc);expect(documentToHtml(doc)).toContain('font-size:16px');
});
it('RTY05 empty summary and paragraph retain independent typography without text',()=>{
 const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'paragraph',attrs:{style:{fontFamily:'serif',fontSizeOverride:18}},content:[]},{type:'details',content:[{type:'detailsSummary',attrs:{level:3,style:{fontFamily:'monospace',fontSizeOverride:20}},content:[]},{type:'detailsContent',content:[{type:'paragraph',content:[]}]}]}]});
 expect(parseRichDocument(editorDocumentToCanonical(canonicalDocumentToEditor(doc)))).toEqual(doc);
});
for(const value of [0,513,-1,1.5,'20',null])it(`RTY11 rejects invalid override ${JSON.stringify(value)}`,()=>{
 for(const type of ['paragraph','heading','detailsSummary']){
 const node={type,attrs:{style:{fontSizeOverride:value}},content:[]};const content=type==='detailsSummary'?[{type:'details',content:[node,{type:'detailsContent',content:[{type:'paragraph',content:[]}]}]}]:[node];
 expect(()=>parseRichDocument({type:'doc',schema:1,content})).toThrow(/Invalid rich/);
 }
});
it('RTY11 legacy documents and heading size mapping remain byte-equivalent',()=>{
 const legacy={type:'doc',schema:1,content:[{type:'paragraph',attrs:{style:{fontFamily:'serif',fontSize:12}},content:[{...text,marks:[{type:'fontSize',attrs:{value:22}}]}]},{type:'heading',attrs:{style:{fontSize:24}},content:[text]}]};
 expect(parseRichDocument(editorDocumentToCanonical(canonicalDocumentToEditor(legacy)))).toEqual(legacy);expect([28,24,20,18,16,14].map(richHeadingLevel)).toEqual([1,2,3,4,5,6]);
});
