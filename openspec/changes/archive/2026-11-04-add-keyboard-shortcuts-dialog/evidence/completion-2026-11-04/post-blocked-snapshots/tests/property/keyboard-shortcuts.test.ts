import {expect,it} from 'vitest';
import fc from 'fast-check';
import {SHORTCUTS,filterShortcuts,helpBounds} from '../../apps/web/src/keyboard-shortcuts.js';
it('KS03/04 query does not mutate catalog and dialog bounds stay reachable (seed20261019/200)',()=>{
 const original=JSON.stringify(SHORTCUTS);
 fc.assert(fc.property(fc.integer({min:240,max:3000}),fc.integer({min:240,max:2000}),fc.double({min:.5,max:2,noNaN:true}),fc.integer({min:-5000,max:5000}),fc.string({maxLength:80}),(width,height,zoom,position,query)=>{
  const r=helpBounds({width,height,zoom},{left:position,top:position});
  expect(r.left).toBeGreaterThanOrEqual(0);expect(r.top).toBeGreaterThanOrEqual(0);expect(r.width).toBeGreaterThan(0);expect(r.height).toBeGreaterThan(0);
  expect(r.left+r.width).toBeLessThanOrEqual(width/zoom+.001);expect(r.top+r.height).toBeLessThanOrEqual(height/zoom+.001);
  const rows=filterShortcuts({screen:'Журнал',blocks:true,editing:true},query,true);expect(rows.every(row=>SHORTCUTS.includes(row))).toBe(true);expect(JSON.stringify(SHORTCUTS)).toBe(original);
 }),{seed:20261019,numRuns:200});
});
