import {expect,it} from 'vitest';
import fc from 'fast-check';
import {renderToStaticMarkup} from 'react-dom/server';
import {menuPlacement,EditorMenuGroup} from '../../packages/editor-ui/src/editor-menu-popover.js';
import {EditorMenuIcon} from '../../packages/editor-ui/src/editor-menu-icons.js';

it('CEM04 popup fits the visible viewport above or below the anchor at every scale',()=>{
 fc.assert(fc.property(fc.integer({min:240,max:1600}),fc.integer({min:320,max:1200}),fc.integer({min:0,max:1500}),fc.constantFrom(.5,1,2),(vw,vh,raw,scale)=>{
  const x=Math.min(raw,vw-24),y=Math.min(raw,vh-24),width=Math.min(280*scale,vw-16),height=Math.min(260*scale,vh-16);
  const result=menuPlacement({left:x,right:x+24,top:y,bottom:y+24},width,height,vw,vh);
  expect(result.left).toBeGreaterThanOrEqual(8);expect(result.left+width).toBeLessThanOrEqual(vw-8);
  expect(result.top).toBeGreaterThanOrEqual(8);expect(result.top+height).toBeLessThanOrEqual(vh-8);
 }),{seed:20261113,numRuns:300});
 expect(menuPlacement({left:750,right:775,top:550,bottom:578},260,240,799,600).top).toBeLessThan(550);
});
it('CEM01 CEM03 groups have labelled focusable triggers and consistent decorative icons',()=>{
 const html=renderToStaticMarkup(<EditorMenuGroup label="Текст" icon="text"><button aria-label="Список">•≡</button></EditorMenuGroup>);
 expect(html).toContain('<span>Список</span>');
 expect(html).toContain('aria-haspopup="dialog"');expect(html).toContain('aria-expanded="false"');expect(html).toContain('aria-label="Текст"');expect(html).toContain('popover="auto"');
 for(const name of ['bold','italic','text','insert','table','rows','columns','cells','copy','expand']){
  const icon=renderToStaticMarkup(<EditorMenuIcon name={name}/>);expect(icon).toContain('width="16"');expect(icon).toContain('height="16"');expect(icon).toContain('aria-hidden="true"');
 }
});
