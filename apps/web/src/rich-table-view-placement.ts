/** UI geometry only. Coordinates and dimensions are expressed in one viewport space. */
export interface Rect {readonly left:number;readonly top:number;readonly width:number;readonly height:number;}
export type TableViewPlacement='overlay'|'above'|'below'|'left'|'right'|'separate'|'workspace';
interface Input {readonly pane:Rect;readonly table:Rect;readonly panel:{readonly width:number;readonly height:number};readonly reserve:number;readonly previous?:TableViewPlacement|undefined;readonly buttonSize?:number;}
export interface TableViewGeometry {readonly mode:TableViewPlacement;readonly panel:Rect;readonly button:Rect;readonly visible:boolean;readonly space?:number;}
const right=(r:Rect)=>r.left+r.width,bottom=(r:Rect)=>r.top+r.height;
function validate(r:Rect):void{if(!Object.values(r).every(Number.isFinite)||r.width<0||r.height<0)throw Error('Invalid table-view rectangle');}
const clamp=(n:number,low:number,high:number)=>Math.max(low,Math.min(n,Math.max(low,high)));
export function intersectRects(rects:readonly Rect[]):Rect{
 if(!rects.length)return{left:0,top:0,width:0,height:0};rects.forEach(validate);
 const left=Math.max(...rects.map(r=>r.left)),top=Math.max(...rects.map(r=>r.top));
 return{left,top,width:Math.max(0,Math.min(...rects.map(right))-left),height:Math.max(0,Math.min(...rects.map(bottom))-top)};
}

/** Natural content measurements only; no previously assigned frame height enters this sum. */
export function naturalPanelHeight(metrics:{content:number;padding:number;header:number;footer:number;border:number}):number{
 if(!Object.values(metrics).every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid natural panel measurements');
 return Object.values(metrics).reduce((sum,n)=>sum+n,0);
}
/** Table coordinates exclude its own applied reserve. A supplied reserve stays fixed during user scrolling. */
export function placeTableWorkspace(input:{window:Rect;lane:Rect;table:Rect;panel:{width:number;height:number;minimumHeight:number};reserve:number;space?:number;anchorTop?:number}):{mode:'above'|'workspace';panel:Rect;space:number}{
 const{window:v,lane,table,panel,reserve}=input;[v,lane,table].forEach(validate);
 if(![panel.width,panel.height,panel.minimumHeight,reserve,input.space??0].every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid workspace size');
 const horizontal=intersectRects([{...v,top:0,height:1},{...lane,top:0,height:1}]),margin=Math.min(8,horizontal.width/2),width=Math.max(0,Math.min(Math.max(240,panel.width),horizontal.width-2*margin));
 const context=Math.min(table.height,reserve),available=Math.max(0,v.height-16-context),mode=available>=panel.minimumHeight?'above':'workspace';
 const height=mode==='workspace'?Math.max(panel.minimumHeight,Math.min(panel.height,Math.max(0,v.height-16))):Math.min(panel.height,available);
 const anchor=Math.max(table.top,lane.top,v.top),space=input.space??Math.max(0,height+16-(anchor-v.top)),left=clamp(Math.max(table.left,horizontal.left),horizontal.left+margin,horizontal.left+horizontal.width-margin-width);
 const top=mode==='workspace'?(input.anchorTop??anchor)+space-height-8:Math.min(Math.max(table.top+space-height-8,v.top+8),table.top+space+table.height-context-height-8);
 return{mode,panel:{left,top,width,height},space};
}
export function placeTableView({pane,table,panel,reserve,previous,buttonSize=30}:Input):TableViewGeometry{
 validate(pane);validate(table);if(![panel.width,panel.height,reserve,buttonSize].every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid table-view size');
 const marginX=Math.min(8,pane.width/2),marginY=Math.min(8,pane.height/2),gap=8;
 const width=Math.min(Math.max(240,panel.width),Math.max(0,pane.width-2*marginX)),height=Math.min(360,panel.height,Math.max(0,pane.height-2*marginY));
 const visibleRect=intersectRects([pane,table]),visible=visibleRect.width>0&&visibleRect.height>0;
 const x=clamp(visibleRect.left,pane.left+marginX,right(pane)-marginX-width);
 const buttonWidth=Math.min(buttonSize,pane.width),buttonHeight=Math.min(buttonSize,pane.height);
 const button={left:clamp(visibleRect.left,pane.left+marginX,right(pane)-marginX-buttonWidth),top:Math.min(Math.max(table.top-buttonHeight-gap,pane.top+marginY),bottom(table)-buttonHeight),width:buttonWidth,height:buttonHeight};
 const overlay={left:x,top:Math.min(Math.max(table.top-height-gap,pane.top+marginY),bottom(table)-height),width,height};
 const result=(mode:TableViewPlacement,panelRect:Rect):TableViewGeometry=>({mode,panel:panelRect,button,visible});
 if(!visible||table.height>=height+Math.max(44,reserve)+gap)return result('overlay',overlay);
 const above=table.top-pane.top-marginY-gap,below=bottom(pane)-bottom(table)-marginY-gap;
 const y=clamp(table.top,pane.top+marginY,bottom(pane)-marginY-height);
 const candidates=new Map<TableViewPlacement,Rect>();
 if(above>=height)candidates.set('above',{left:x,top:table.top-height-gap,width,height});
 if(right(table)+gap+width<=right(pane)-marginX)candidates.set('right',{left:right(table)+gap,top:y,width,height});
 if(table.left-gap-width>=pane.left+marginX)candidates.set('left',{left:table.left-gap-width,top:y,width,height});
 if(above>=160)candidates.set('above',{left:x,top:table.top-Math.min(height,above)-gap,width,height:Math.min(height,above)});
 if(below>=160)candidates.set('below',{left:x,top:bottom(table)+gap,width,height:Math.min(height,below)});
 if(previous&&previous!=='overlay'&&previous!=='separate'){const prior=candidates.get(previous);if(prior)return result(previous,prior);}
 if(above>=height)return result('above',candidates.get('above')!);
 for(const mode of ['right','left'] as const){const side=candidates.get(mode);if(side)return result(mode,side);}
 for(const mode of above>=below?['above','below'] as const:['below','above'] as const){const free=candidates.get(mode);if(free)return result(mode,free);}
 return result('separate',{left:pane.left+marginX,top:pane.top+marginY,width:Math.max(0,pane.width-2*marginX),height:Math.max(0,pane.height-2*marginY)});
}
