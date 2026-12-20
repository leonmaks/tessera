import {it,expect} from 'vitest';import fc from 'fast-check';import {parseRichDocument,canonicalDocumentToEditor,editorDocumentToCanonical} from '@tessera-ts/domain';
it('RTY03 200 arbitrary sizes preserve heading level, text, marks and neighboring rows through canonical roundtrip',()=>{
 fc.assert(fc.property(fc.integer({min:1,max:512}),fc.constantFrom('Inter','serif','monospace'),(size,family)=>{
 const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'heading',attrs:{style:{fontSize:24,fontSizeOverride:size,fontFamily:family}},content:[{type:'text',text:'Alpha Beta',marks:[{type:'bold'}]}]},{type:'paragraph',content:[{type:'text',text:'Unchanged'}]}]});const native=canonicalDocumentToEditor(doc) as {content:{attrs:{level:number}}[]};expect(native.content[0]!.attrs.level).toBe(2);expect(editorDocumentToCanonical(native)).toEqual(doc);
 }),{seed:20261105,numRuns:200});
});
