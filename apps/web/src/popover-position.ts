export interface PopoverPosition {left:number;top:number;}
/** All dimensions are CSS pixels in the same zoom coordinate system. */
export function clampPopoverPosition(position:PopoverPosition,width:number,height:number,viewportWidth:number,viewportHeight:number):PopoverPosition{
 return {left:Math.max(8,Math.min(position.left,viewportWidth-width-8)),top:Math.max(8,Math.min(position.top,viewportHeight-height-8))};
}
