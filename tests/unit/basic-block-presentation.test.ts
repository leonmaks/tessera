import { expect, it } from 'vitest';
import fc from 'fast-check';
import { basicBlockKind, basicBlockMode, resizeBasicBlock, DEFAULT_BASIC_BLOCK_STATE } from '../../apps/web/src/basic-block-presentation.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';
import { toggleBasicBlockHeight, readBasicBlockViews, persistBasicBlockViews } from '../../apps/web/src/basic-block-presentation.js';

const projection = (text: string) => projectBlockContent({ type: 'doc', schema: 1, content: text.split('\n').map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] })) });
it('double-click height toggle never overwrites the chosen height', () => {
  fc.assert(fc.property(fc.integer({ min: 38, max: 6000 }), height => {
    const preview = { mode: 'fixed' as const, height };
    expect(toggleBasicBlockHeight(preview)).toEqual({ mode: 'auto', height });
    expect(toggleBasicBlockHeight(toggleBasicBlockHeight(preview))).toEqual(preview);
  }), { seed: 20261017, numRuns: 100 });
});
it('persists only validated graph-scoped presentation and survives broken storage', () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const uuid = '11111111-1111-4111-8111-111111111111';
  const views = new Map([[uuid, { mode: 'fixed' as const, height: 173 }]]);
  persistBasicBlockViews(storage, 'graph-a', views);
  expect(readBasicBlockViews(storage, 'graph-a')).toEqual(views);
  expect(readBasicBlockViews(storage, 'graph-b').size).toBe(0);
  const key = [...values.keys()][0]!;
  for (const raw of ['{bad', 'null', '{"version":99}', JSON.stringify({ version: 2, entries: [[uuid, { mode: ['auto'], height: 100 }]] }), JSON.stringify({ version: 2, entries: [[uuid, { mode: 'fixed', height: -1 }], ['bad-id', { mode: 'auto', height: 99 }]] })]) {
    values.set(key, raw); expect(readBasicBlockViews(storage, 'graph-a').size).toBe(0);
  }
  const denied = { getItem: () => { throw Error('denied'); }, setItem: () => { throw Error('denied'); } };
  expect(readBasicBlockViews(denied, 'graph-a').size).toBe(0);
  expect(() => persistBasicBlockViews(denied, 'graph-a', views)).not.toThrow();
});
it('separates logical lines from layout overflow and rejects clipping invalid content', () => {
  expect(basicBlockKind(projection('Short'), false)).toBe('short');
  expect(basicBlockKind(projection('Long'), true)).toBe('long');
  expect(basicBlockKind(projection('First\nSecond'), true)).toBe('multiline');
  expect(basicBlockKind(projectBlockContent(null, 'Recoverable'), true)).toBe('invalid');
});
it('derives read/edit/reveal geometry without changing either remembered preference', () => {
  expect(DEFAULT_BASIC_BLOCK_STATE).toEqual({ mode: 'auto', height: 84 });
  for (const mode of ['auto','fixed'] as const) {
    const state = Object.freeze({mode,height:173});
    for (const editing of [false,true]) for (const revealed of [false,true]) {
      expect(basicBlockMode(state,editing,revealed)).toBe(revealed || (editing && mode==='auto') ? 'full' : mode==='auto' ? 'line' : 'preview');
      expect(state).toEqual({mode,height:173});
    }
  }
});
it('converts rendered pointer distance into bounded CSS height', () => {
  expect(resizeBasicBlock(84, 130, 1.3, 38)).toEqual({ mode: 'fixed', height: 184 });
  expect(resizeBasicBlock(84, -1000, 1.3, 38).height).toBe(38);
  expect(resizeBasicBlock(84, 100000, 1, 38).height).toBe(6000);
  for (const bad of [NaN, Infinity, -Infinity]) expect(Number.isFinite(resizeBasicBlock(bad, bad, bad, bad).height)).toBe(true);
});
it('migrates old graph preferences without modifying v1, with v2 taking precedence', () => {
  const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333'];
  const legacy=JSON.stringify({version:1,entries:ids.map((id,i)=>[id,{mode:['line','preview','full'][i],height:100+i}])});
  const values=new Map([['tessera.basic-blocks.v1:graph%20a',legacy]]);
  const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
  const migrated=readBasicBlockViews(storage,'graph a');
  expect([...migrated.values()]).toEqual([{mode:'auto',height:100},{mode:'fixed',height:101},{mode:'fixed',height:102}]);
  expect(readBasicBlockViews(storage,'graph b').size).toBe(0);
  persistBasicBlockViews(storage,'graph a',migrated);
  expect(values.get('tessera.basic-blocks.v1:graph%20a')).toBe(legacy);
  expect(JSON.parse(values.get('tessera.basic-blocks.v2:graph%20a')!)).toEqual({version:2,entries:[...migrated]});
  values.set('tessera.basic-blocks.v2:graph%20a','broken');
  expect(readBasicBlockViews(storage,'graph a').size).toBe(0);
});
it('validates every persisted entry independently and rejects non-finite heights and obsolete v2 modes', () => {
  const id='11111111-1111-4111-8111-111111111111';
  for(const state of [{mode:'fixed',height:0},{mode:'auto',height:6001},{mode:'full',height:100},{mode:'line',height:100},{mode:'fixed',height:null}]) {
    expect(readBasicBlockViews({getItem:()=>JSON.stringify({version:2,entries:[[id,state]]}),setItem:()=>{}},'x').size).toBe(0);
  }
});
it('keeps arbitrary geometry finite and obeys the scale invariant', () => {
  fc.assert(fc.property(fc.integer({ min: 40, max: 1000 }), fc.integer({ min: -2000, max: 2000 }), fc.double({ min: .25, max: 4, noNaN: true }), (height, delta, scale) => {
    const a = resizeBasicBlock(height, delta, 1, 38);
    const b = resizeBasicBlock(height, delta * scale, scale, 38);
    expect(b.height).toBeCloseTo(a.height, 8);
    expect(b.height).toBeGreaterThanOrEqual(38);
    expect(b.height).toBeLessThanOrEqual(6000);
  }), { seed: 20261014, numRuns: 200 });
});
