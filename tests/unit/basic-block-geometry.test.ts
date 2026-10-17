import { expect, it } from 'vitest';
import fc from 'fast-check';
import { visibleTextLines } from '../../apps/web/src/basic-block-geometry.js';
const first={left:0,right:80,top:0,bottom:20},second={left:0,right:60,top:28,bottom:48};
it('keeps a visual line through its midpoint then hides it and its partial pixels together',()=>{
  for(const bottom of [38,39,47])expect(visibleTextLines([first,second],bottom)).toEqual({last:second,clipAt:bottom});
  expect(visibleTextLines([first,second],37)).toEqual({last:first,clipAt:28});
});
it('treats mixed inline fragments as one line and follows its final fragment',()=>{
  const normal={left:0,right:35,top:30,bottom:46},bold={left:35,right:90,top:28,bottom:48};
  expect(visibleTextLines([first,normal,bold],38)).toEqual({last:{left:0,right:90,top:28,bottom:48},clipAt:38});
  expect(visibleTextLines([first,normal,bold],37)).toEqual({last:first,clipAt:28});
});
it('never paints a rejected later line even when resize intersects its upper half',()=>{
  fc.assert(fc.property(fc.integer({min:1,max:30}),fc.double({min:0,max:500,noNaN:true}), (count,bottom)=>{
    const fragments=Array.from({length:count},(_,i)=>({left:0,right:50+i,top:i*28,bottom:i*28+20}));
    const result=visibleTextLines(fragments,bottom), accepted=fragments.filter(line=>(line.top+line.bottom)/2<=bottom);
    expect(result.last).toEqual(accepted.at(-1));expect(result.clipAt).toBeLessThanOrEqual(bottom);
    for(const line of fragments.slice(accepted.length))expect(result.clipAt).toBeLessThanOrEqual(line.top);
  }),{numRuns:150});
});
