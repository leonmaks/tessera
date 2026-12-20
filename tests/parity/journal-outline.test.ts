import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {treeUnder} from '../../apps/web/src/journal-views.js';
import {journalPath} from '../../apps/web/src/journal-outline.js';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {BasicDescendantControl} from '../../apps/web/src/basic-block-view.js';

// Behavioral fixture observed in the pinned DB renderer (block.cljs and ui.css).
// Plugin colors and Tessera tabs are local product decisions covered in Playwright.
it('matches the pinned parent-only disclosure and keeps the collapsed node visible',()=>{
  expect(JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit).toBe('be800f171172c259d4dd942346e4d247a0783738');
  const blocks=['a','b','c','d'].map((uuid,i)=>({uuid,content:uuid,page:'page',order:uuid,parent:['page','a','b','a'][i]!}));
  const actual=(collapsed:Set<string>)=>treeUnder('page',blocks,collapsed).map(({uuid,depth})=>{
    const markup=renderToStaticMarkup(createElement(BasicDescendantControl,{hasChildren:blocks.some(b=>b.parent===uuid),expanded:!collapsed.has(uuid),onToggle(){}}));
    return [uuid,depth,markup.match(/aria-expanded="(true|false)"/)?.[1]??null];
  });
  expect(actual(new Set())).toEqual([['a',0,'true'],['b',1,'true'],['c',2,null],['d',1,null]]);
  expect(actual(new Set(['b']))).toEqual([['a',0,'true'],['b',1,'false'],['d',1,null]]);
  expect(journalPath(blocks,'c')).toEqual(['a','b','c']);
});
