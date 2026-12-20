import type {EditorCommand} from '@tessera-ts/graph-client';

export type BlockNavigation='nextSibling'|'previousSibling'|'nextBlock'|'previousBlock';
export type BlockAction='after'|'before'|'first'|'last'|'moveDown'|'moveUp'|'indent'|'outdent'|'delete'|'undo'|BlockNavigation;
export function isBlockNavigation(action:BlockAction):action is BlockNavigation{return action==='nextSibling'||action==='previousSibling'||action==='nextBlock'||action==='previousBlock';}
export const BLOCK_ACTIONS:readonly {id:BlockAction;label:string;shortcut:string}[]=[
 {id:'after',label:'Создать после текущего блока',shortcut:'Alt+Shift+↓'},
 {id:'before',label:'Создать перед текущим блоком',shortcut:'Alt+Shift+↑'},
 {id:'first',label:'Создать первым на странице',shortcut:'Alt+Shift+Home'},
 {id:'last',label:'Создать последним на странице',shortcut:'Alt+Shift+End'},
 {id:'moveDown',label:'Переместить вниз',shortcut:'Alt+↓'},
 {id:'moveUp',label:'Переместить вверх',shortcut:'Alt+↑'},
 {id:'indent',label:'Вложить в предыдущий соседний блок',shortcut:'Alt+→'},
 {id:'outdent',label:'Вывести на уровень выше',shortcut:'Alt+←'},
 {id:'delete',label:'Удалить текущий блок',shortcut:'Alt+Shift+Backspace'},
 {id:'undo',label:'Отменить действие',shortcut:'Ctrl+Z'},
];
interface PhysicalKey {code:string;key?:string;altKey:boolean;shiftKey:boolean;ctrlKey:boolean;metaKey:boolean;repeat?:boolean;isComposing?:boolean;keyCode?:number;defaultPrevented?:boolean;getModifierState?:(key:string)=>boolean;}
function ignoresBlockShortcut(event:PhysicalKey):boolean{
 return !!(event.defaultPrevented||event.repeat||event.isComposing||event.keyCode===229||event.getModifierState?.('AltGraph'));
}
export const PAGE_REDO_SHORTCUT='Ctrl+Shift+Z';
export function isPageRedoShortcut(event:PhysicalKey):boolean{
 return !ignoresBlockShortcut(event)&&event.code==='KeyZ'&&event.ctrlKey&&event.shiftKey&&!event.altKey&&!event.metaKey;
}
export function resolveBlockShortcut(event:PhysicalKey):BlockAction|'menu'|undefined{
 if(ignoresBlockShortcut(event))return;
 if(event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey&&event.code==='KeyZ')return 'undo';
 if(event.ctrlKey&&!event.metaKey&&!event.altKey){if(event.code==='PageDown')return event.shiftKey?'nextBlock':'nextSibling';if(event.code==='PageUp')return event.shiftKey?'previousBlock':'previousSibling';}
 if(event.ctrlKey||event.metaKey)return;
 if(!event.shiftKey){if(!event.altKey)return;switch(event.code){case 'ArrowDown':return 'moveDown';case 'ArrowUp':return 'moveUp';case 'ArrowRight':return 'indent';case 'ArrowLeft':return 'outdent';default:return;}}
 if(!event.altKey)return event.code==='F10'?'menu':undefined;
 switch(event.code){case 'ArrowDown':return 'after';case 'ArrowUp':return 'before';case 'Home':return 'first';case 'End':return 'last';case 'Backspace':return 'delete';default:return;}
}
export interface ActionBlock {readonly uuid:string;readonly parent:string;readonly page:string;readonly order:string;}
interface ActionIndex {readonly byId:ReadonlyMap<string,ActionBlock>;readonly children:ReadonlyMap<string,readonly ActionBlock[]>;readonly positions:ReadonlyMap<string,number>;readonly descendants:ReadonlyMap<string,number>;}
const projectionIndexes=new WeakMap<readonly ActionBlock[],ActionIndex>();
function indexFor(blocks:readonly ActionBlock[]):ActionIndex{
 const cached=projectionIndexes.get(blocks);if(cached)return cached;
 const byId=new Map(blocks.map(b=>[b.uuid,b])),children=new Map<string,ActionBlock[]>(),positions=new Map<string,number>(),descendants=new Map<string,number>(),remaining=new Map<string,number>();
 for(const block of blocks){const list=children.get(block.parent)??[];list.push(block);children.set(block.parent,list);descendants.set(block.uuid,0);}
 for(const list of children.values()){list.sort((a,b)=>a.order<b.order?-1:a.order>b.order?1:a.uuid.localeCompare(b.uuid));list.forEach((block,index)=>positions.set(block.uuid,index));}
 const leaves:string[]=[];for(const block of blocks){const count=children.get(block.uuid)?.length??0;remaining.set(block.uuid,count);if(!count)leaves.push(block.uuid);}
 for(let i=0;i<leaves.length;i++){const uuid=leaves[i]!,parent=byId.get(uuid)!.parent;if(!byId.has(parent))continue;descendants.set(parent,(descendants.get(parent)??0)+1+(descendants.get(uuid)??0));const n=(remaining.get(parent)??0)-1;remaining.set(parent,n);if(n===0)leaves.push(parent);}
 const index={byId,children,positions,descendants};projectionIndexes.set(blocks,index);return index;
}
function under(index:ActionIndex,uuid:string,root:string):boolean{
 const seen=new Set<string>();let block=index.byId.get(uuid);
 while(block&&!seen.has(block.uuid)){if(block.parent===root)return true;seen.add(block.uuid);block=index.byId.get(block.parent);}
 return false;
}
/** Validate a focus target and derive only its ancestors inside the explicit content root. */
export function blockNavigationPath(blocks:readonly ActionBlock[],uuid:string,root:string):readonly string[]|undefined{
 const index=indexFor(blocks);if(!under(index,uuid,root))return;
 const ancestors:string[]=[];let parent=index.byId.get(uuid)!.parent;
 while(parent!==root){ancestors.push(parent);parent=index.byId.get(parent)!.parent;}
 return ancestors;
}
/** Focus traversal reads immutable projections; collapsed state never excludes a full-tree target. */
export function planBlockNavigation(action:BlockNavigation,blocks:readonly ActionBlock[],uuid:string,root:string):{uuid:string;ancestors:readonly string[]}|undefined{
 const index=indexFor(blocks),block=index.byId.get(uuid);if(!block||!under(index,uuid,root))return;
 const forward=action==='nextSibling'||action==='nextBlock';let target:ActionBlock|undefined;
 if(action==='nextSibling'||action==='previousSibling')target=index.children.get(block.parent)?.[(index.positions.get(uuid)??-1)+(forward?1:-1)];
 else{
  const ordered:ActionBlock[]=[],stack=[...(index.children.get(root)??[])].reverse(),seen=new Set<string>();
  while(stack.length){const node=stack.pop()!;if(seen.has(node.uuid))continue;seen.add(node.uuid);ordered.push(node);const children=index.children.get(node.uuid)??[];for(let i=children.length-1;i>=0;i--)stack.push(children[i]!);}
  const at=ordered.findIndex(node=>node.uuid===uuid);if(at<0)return;target=ordered[at+(forward?1:-1)];
 }
 if(!target)return;const ancestors=blockNavigationPath(blocks,target.uuid,root);return ancestors?{uuid:target.uuid,ancestors}:undefined;
}
export function blockActionState(blocks:readonly ActionBlock[],uuid:string,root:string):{canIndent:boolean;canOutdent:boolean;canMoveUp:boolean;canMoveDown:boolean;descendants:number}{
 const index=indexFor(blocks),block=index.byId.get(uuid),valid=!!block&&under(index,uuid,root),position=index.positions.get(uuid)??-1;
 return {canIndent:valid&&position>0,canOutdent:valid&&block.parent!==root&&under(index,block.parent,root),canMoveUp:valid&&position>0,canMoveDown:valid&&position>=0&&position+1<(index.children.get(block.parent)?.length??0),descendants:valid?(index.descendants.get(uuid)??0):0};
}
/** Pure command planning over immutable worker projections. Order tokens are read, never created. */
export function planBlockAction(action:BlockAction,blocks:readonly ActionBlock[],uuid:string,root:string):EditorCommand|undefined{
 const index=indexFor(blocks),block=index.byId.get(uuid);if(!block||!under(index,uuid,root))return;
 const available=blockActionState(blocks,uuid,root);
 switch(action){
  case 'after':case 'before':return{kind:'block.insert',parent:block.parent,content:'',anchor:{block:uuid,placement:action}};
  case 'first':{const first=index.children.get(root)?.[0];return{kind:'block.insert',parent:root,content:'',...(first?{anchor:{block:first.uuid,placement:'before' as const}}:{})};}
  case 'last':return{kind:'block.insert',parent:root,content:''};
  case 'moveDown':case 'moveUp':{
   const down=action==='moveDown';if(!(down?available.canMoveDown:available.canMoveUp))return;
   const neighbor=index.children.get(block.parent)![(index.positions.get(uuid)!)+(down?1:-1)]!;
   return{kind:'block.move',uuids:[uuid],target:neighbor.uuid,placement:down?'after':'before'};
  }
  case 'indent':return available.canIndent?{kind:'block.indent',uuids:[uuid]}:undefined;
  case 'outdent':return available.canOutdent?{kind:'block.outdent',uuids:[uuid]}:undefined;
  case 'delete':return{kind:'block.delete',uuids:[uuid]};
  case 'undo':return{kind:'history.undo'};
 }
}
