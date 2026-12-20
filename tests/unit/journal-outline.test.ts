import {expect,it} from 'vitest';
import fc from 'fast-check';
import {readFileSync} from 'node:fs';
import {journalPath,appendTab,connector,readJournalTabState,persistJournalTabState} from '../../apps/web/src/journal-outline.js';

it('scopes the default font metrics to journal text surfaces',()=>{
  const css = readFileSync(new URL('../../apps/web/src/journal-outline.css', import.meta.url), 'utf8');
  const declarations = css.match(/\.basic-content-slot \.rich-block\s*\{([^}]*)\}/)?.[1] ?? '';
  expect(declarations).toMatch(/font-size:\s*16px\s*;/);
  expect(declarations).toMatch(/line-height:\s*1\.5\s*;/);
});

it('draws the selected parent chain with an eight pixel turn and a gap for the child dot',()=>{
  expect(connector(30,18,61,83)).toBe('M30 22 V75 a8 8 0 0 0 8 8 H53');
  expect(journalPath([{uuid:'a',parent:'b'},{uuid:'b',parent:'a'}],'a')).toEqual([]);
});

it('round trips ordered tab IDs per graph and discards malformed or duplicate IDs',()=>{
  const entries = new Map<string,string>();
  const storage = {
    getItem: (key:string) => entries.get(key) ?? null,
    setItem: (key:string,value:string) => { entries.set(key,value); },
  };
  const block = '07cc26b6-6b69-4a2a-a0dc-18b25c64af9e';
  const ids = ['2037-01-21', block, '2037-01-22'];
  persistJournalTabState(storage, 'first-graph', { ids, active: block });
  expect(readJournalTabState(storage, 'first-graph')).toEqual({ ids, active: block });
  expect(readJournalTabState(storage, 'second-graph')).toBeUndefined();
  const key = [...entries.keys()][0]!;
  entries.set(key, JSON.stringify({ version: 1, ids: [ids[0], ids[0], '2037-02-31', block], active: 'not-a-tab' }));
  expect(readJournalTabState(storage, 'first-graph')).toEqual({ ids: [ids[0], block] });
  entries.set(key, JSON.stringify({ version: 1, ids: ['bad'], active: 'bad' }));
  expect(readJournalTabState(storage, 'first-graph')).toBeUndefined();
  entries.set(key, JSON.stringify({ version: 1, ids: [] }));
  expect(readJournalTabState(storage, 'first-graph')).toEqual({ ids: [] });
  entries.set(key, '{');
  expect(readJournalTabState(storage, 'first-graph')).toBeUndefined();
});
it('keeps ancestors in root order and day and block tabs unique when revisiting',()=>{
  fc.assert(fc.property(fc.integer({min:1,max:150}),depth=>{
    const items=Array.from({length:depth},(_,i)=>({uuid:String(i),parent:String(i-1)}));
    const ids=items.map(x=>x.uuid);
    expect(journalPath(items,ids.at(-1))).toEqual(ids);
    const tabs=['2026-12-19',...ids];
    expect(appendTab(tabs,ids[0]!)).toEqual(tabs);
    expect(appendTab(tabs,'2026-12-20')).toEqual([...tabs,'2026-12-20']);
  }));
});
