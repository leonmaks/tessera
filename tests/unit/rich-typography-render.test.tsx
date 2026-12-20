import {it,expect} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';import {readFileSync} from 'node:fs';import {RichReadonlyView} from '../../apps/web/src/rich-readonly-view.js';import {parseRichDocument} from '@tessera-ts/domain';
it('RTY03 RTY04 read view preserves independent paragraph summary and H2 visible typography',()=>{
 const document=parseRichDocument(JSON.parse(readFileSync('tests/fixtures/editor/rich-typography.json','utf8'))),html=renderToStaticMarkup(<RichReadonlyView document={document}/>);
 expect(html).toContain('font-family:serif;font-size:18px');expect(html).toMatch(/<h2[^>]*font-size:16px/);expect(html).toMatch(/<h3[^>]*font-family:monospace;font-size:20px/);expect(html).toContain('data-rich-font-size');
});
it('RTY11 explicit font mark stays inside code and unsafe CSS families never render',()=>{
 const doc=parseRichDocument({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'Code',marks:[{type:'code'},{type:'fontSize',attrs:{value:24}},{type:'fontFamily',attrs:{value:'bad; color:red'}}]}]}]});const html=renderToStaticMarkup(<RichReadonlyView document={doc}/>);expect(html).toMatch(/<code[^>]*>.*font-size:24px/);expect(html).not.toContain('color:red');
});

it('RTY11 standard semantic heading sizes retain bare legacy markup',()=>{
 const document=parseRichDocument({type:'doc',schema:1,content:[28,24,20,18,16,14].map((fontSize,i)=>({type:'heading',attrs:{style:{fontSize}},content:[{type:'text',text:'H'+(i+1)}]}))});const html=renderToStaticMarkup(<RichReadonlyView document={document}/>);for(let level=1;level<=6;level++)expect(html).toContain('<h'+level+'>H'+level+'</h'+level+'>');
});
