import {it,expect} from 'vitest';
import fc from 'fast-check';
import {placeTableView} from '../../apps/web/src/rich-table-view-placement.js';
it('TVP03–08 finite placement stays horizontal and respects overlay or alternative bounds',()=>{
 fc.assert(fc.property(fc.record({width:fc.integer({min:100,max:2000}),height:fc.integer({min:80,max:1500}),left:fc.integer({min:-1000,max:1000}),top:fc.integer({min:-2000,max:1400}),tw:fc.integer({min:1,max:3000}),th:fc.integer({min:1,max:3000}),ph:fc.integer({min:100,max:360})}),v=>{
  const pane={left:0,top:0,width:v.width,height:v.height},table={left:v.left,top:v.top,width:v.tw,height:v.th};
  const result=placeTableView({pane,table,panel:{width:320,height:v.ph},reserve:44});
  for(const n of Object.values(result.panel))expect(Number.isFinite(n)).toBe(true);
  if(!result.visible)return;
  expect(result.panel.left).toBeGreaterThanOrEqual(0);expect(result.panel.left+result.panel.width).toBeLessThanOrEqual(v.width);
  if(result.mode==='overlay')expect(result.panel.top+result.panel.height).toBeLessThanOrEqual(table.top+table.height);
  else if(result.mode!=='separate'){
   const x=Math.min(result.panel.left+result.panel.width,table.left+table.width)-Math.max(result.panel.left,table.left);
   const y=Math.min(result.panel.top+result.panel.height,table.top+table.height)-Math.max(result.panel.top,table.top);
   expect(x<=0||y<=0).toBe(true);
  }
 }),{seed:20261115,numRuns:1000});
});
