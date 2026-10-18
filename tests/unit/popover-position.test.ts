import {expect,it} from 'vitest';import {clampPopoverPosition} from '../../apps/web/src/popover-position.js';
it('keeps a moved popup in viewport CSS pixels including short/zoomed viewports',()=>{
 expect(clampPopoverPosition({left:100,top:80},300,250,1000,800)).toEqual({left:100,top:80});
 expect(clampPopoverPosition({left:-30,top:800},300,250,320,420)).toEqual({left:8,top:162});
 expect(clampPopoverPosition({left:999,top:-10},260,280,520/1.4,420/1.4)).toEqual({left:520/1.4-268,top:8});
});
