import {describe,it,expect} from 'vitest';
import {placeTableView,intersectRects,type Rect} from '../../apps/web/src/rich-table-view-placement.js';
const rect=(left:number,top:number,width:number,height:number):Rect=>({left,top,width,height});
const pane=rect(0,0,1000,600),panel={width:320,height:200};
describe('contextual table placement',()=>{
 it('TVP03 places the panel above the table with an eight pixel gap',()=>{
  const result=placeTableView({pane,table:rect(50,300,850,800),panel,reserve:44});
  expect(result.mode).toBe('overlay');expect(result.panel).toMatchObject({left:50,top:92,width:320,height:200});
 });
 it('TVP04 pins at the pane top then yields to the lower table boundary',()=>{
  expect(placeTableView({pane,table:rect(50,-100,850,800),panel,reserve:44}).panel.top).toBe(8);
  expect(placeTableView({pane,table:rect(50,-750,850,800),panel,reserve:44}).panel.top).toBe(-150);
 });
 it('TVP05 uses the visible horizontal edge inside an offset pane',()=>{
  const p=rect(200,60,360,500),result=placeTableView({pane:p,table:rect(-300,100,1000,800),panel,reserve:44});
  expect(result.panel.left).toBe(208);expect(result.panel.left+result.panel.width).toBeLessThanOrEqual(552);
 });
 it('TVP06 uses side space without covering a short table',()=>{
  const result=placeTableView({pane,table:rect(20,30,180,80),panel,reserve:44});
  expect(result.mode).toBe('right');expect(result.panel.left).toBe(208);
 });
 it('TVP07 chooses the larger free vertical area and constrains form height',()=>{
  const result=placeTableView({pane:rect(0,0,360,600),table:rect(20,200,320,80),panel:{width:320,height:360},reserve:44});
  expect(result.mode).toBe('below');expect(result.panel.top).toBe(288);expect(result.panel.height).toBe(304);
 });
 it('TVP08 uses a pane-confined separate mode when no usable free area exists',()=>{
  const result=placeTableView({pane:rect(0,0,360,190),table:rect(20,40,320,100),panel,reserve:44});
  expect(result.mode).toBe('separate');expect(result.panel).toEqual(rect(8,8,344,174));
 });
 it('TVP06 retains a valid selected side instead of switching on scroll',()=>{
  const result=placeTableView({pane,table:rect(20,300,180,80),panel,reserve:44,previous:'right'});
  expect(result.mode).toBe('right');
 });
 it('TVP04 hides controls when the table leaves the visible pane',()=>{
  expect(placeTableView({pane,table:rect(20,-100,900,50),panel,reserve:44}).visible).toBe(false);
 });
 it('TVP05 intersects clipping ancestors and rejects empty intersections',()=>{
  expect(intersectRects([pane,rect(100,60,400,100)])).toEqual(rect(100,60,400,100));
  expect(intersectRects([pane,rect(0,700,100,100)]).height).toBe(0);
 });
 it('TVP05 handles zero-sized or invalid measured geometry safely',()=>{
  expect(placeTableView({pane:rect(0,0,0,0),table:rect(0,0,0,0),panel,reserve:44}).visible).toBe(false);
  expect(()=>placeTableView({pane,table:rect(0,NaN,10,10),panel,reserve:44})).toThrow();
 });
});
