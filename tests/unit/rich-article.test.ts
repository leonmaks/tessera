import {expect,it} from 'vitest';
import {parseRichDocument,documentToPlainText,documentToHtml} from '@tessera-ts/domain';
import * as editor from '../../packages/editor-ui/src/index.js';
const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
it('RP04 represents safe links and inline code without weakening known validation',()=>{
 const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Ссылка',marks:[{type:'link',attrs:{href:'https://example.test/path',title:'Источник'}}]},{type:'text',text:'x < y',marks:[{type:'code'}]}]}]});
 expect(documentToPlainText(doc)).toBe('Ссылкаx < y');expect(documentToHtml(doc)).toContain('href="https://example.test/path"');expect(documentToHtml(doc)).toContain('<code>x &lt; y</code>');
 expect(()=>parseRichDocument({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'x',marks:[{type:'link',attrs:{href:'javascript:alert(1)'}}]}]}]})).toThrow();
});
it('RP04 canonical tables bridge editor header cells spans widths and back without mutation',()=>{
 const to=Reflect.get(editor,'editorDocumentToCanonical') as undefined|((v:unknown)=>unknown),from=Reflect.get(editor,'canonicalDocumentToEditor') as undefined|((v:unknown)=>unknown);expect(typeof to).toBe('function');expect(typeof from).toBe('function');
 const native={type:'doc',content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableHeader',attrs:{colspan:2,rowspan:1,colwidth:[120,140]},content:[paragraph('Header')]}]},{type:'tableRow',content:[{type:'tableCell',attrs:{colspan:1,rowspan:1,colwidth:null},content:[paragraph('A')]},{type:'tableCell',attrs:{colspan:1,rowspan:1,colwidth:null},content:[paragraph('B')]}]}]}]},before=JSON.stringify(native);
 const canonical=parseRichDocument(to!(native));expect(canonical.content[0]).toMatchObject({type:'table',content:[{type:'tableHeaderRow',content:[{type:'tableCell',attrs:{colspan:2,colwidth:[120,140]}}]},{type:'tableRow'}]});
 expect(to!(from!(canonical))).toEqual(canonical);expect(JSON.stringify(native)).toBe(before);
});
it('RP04 legacy header-row and future opaque payload remain lossless at the canonical bridge',()=>{
 const to=Reflect.get(editor,'editorDocumentToCanonical') as undefined|((v:unknown)=>unknown),from=Reflect.get(editor,'canonicalDocumentToEditor') as undefined|((v:unknown)=>unknown);expect(typeof to).toBe('function');
 const canonical=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableHeaderRow',content:[{type:'tableCell',attrs:{width:200},content:[paragraph('Old')]}]}]},{type:'future-widget',attrs:{payload:'opaque'},content:[{type:'heading',attrs:{level:5},content:[{type:'text',text:'opaque vocabulary'}]}]}]});expect(to!(from!(canonical))).toEqual(canonical);
});
