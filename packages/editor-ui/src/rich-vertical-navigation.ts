import {Extension} from '@tiptap/core';
import {Plugin,TextSelection} from '@tiptap/pm/state';
import type {EditorView} from '@tiptap/pm/view';
import type {Node as PMNode} from '@tiptap/pm/model';

function useNativeEmptyRowArrow(view:EditorView,event:KeyboardEvent):boolean {
  if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return false;
  if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.getModifierState('AltGraph')||event.isComposing||event.keyCode===229||view.composing||!view.editable||view.isDestroyed)return false;
  const {selection}=view.state;
  if(!(selection instanceof TextSelection)||!selection.empty)return false;
  const {$head}=selection,row=$head.parent;
  if(!['paragraph','heading','detailsSummary'].includes(row.type.name))return false;
  for(let depth=1;depth<$head.depth;depth++)if(!['details','detailsContent'].includes($head.node(depth).type.name))return false;
  let previousBreak=false,hasEmptyRow=false;
  row.forEach(node=>{const isBreak=node.type.name==='hardBreak';if(previousBreak&&isBreak)hasEmptyRow=true;previousBreak=isBreak;});
  if(!hasEmptyRow)return false;
  return !view.endOfTextblock(event.key==='ArrowUp'?'up':'down');
}

/**
 * PM's vertical key cleanup can skip every service separator between adjacent hard breaks.
 * Owning this DOM event bypasses that cleanup while leaving the browser's default move intact.
 * The companion publishes only a legitimate native document-start selection before PM's
 * recent-focus fallback can restore the preceding position. It never changes the document.
 */
export const nativeEmptyRowNavigation=Extension.create({
  name:'nativeEmptyRowNavigation',
  priority:2200,
  addProseMirrorPlugins(){
    const pending=new WeakMap<EditorView,{doc:PMNode;row:PMNode;rowStart:number}>();
    const clear=(view:EditorView)=>{pending.delete(view);return false;};
    return[new Plugin({
      props:{handleDOMEvents:{
        keydown(view,event){
          pending.delete(view);
          if(!useNativeEmptyRowArrow(view,event))return false;
          if(event.key==='ArrowUp')pending.set(view,{doc:view.state.doc,row:view.state.selection.$head.parent,rowStart:view.state.selection.$head.start()});
          return true;
        },
        pointerdown:clear,mousedown:clear,blur:clear,beforeinput:clear,compositionstart:clear
      }},
      view(view){
        const owner=view.dom.ownerDocument;
        const publishNativeStart=()=>{
          const intent=pending.get(view);pending.delete(view);
          if(!intent||view.isDestroyed||!view.editable||view.composing||!view.hasFocus()||view.state.doc!==intent.doc)return;
          const selection=owner.getSelection();
          if(!selection?.isCollapsed||!selection.anchorNode||!view.dom.contains(selection.anchorNode))return;
          let position:number;
          try{position=view.posAtDOM(selection.anchorNode,selection.anchorOffset);}catch{return;}
          const start=TextSelection.atStart(intent.doc);
          if(!(start instanceof TextSelection)||position!==start.head||start.$head.parent!==intent.row||start.$head.start()!==intent.rowStart||view.state.selection.eq(start))return;
          view.dispatch(view.state.tr.setSelection(start).setMeta('addToHistory',false));
        };
        owner.addEventListener('selectionchange',publishNativeStart,{capture:true});
        return{
          update(current){if(pending.get(current)?.doc!==current.state.doc)pending.delete(current);},
          destroy(){pending.delete(view);owner.removeEventListener('selectionchange',publishNativeStart,{capture:true});}
        };
      }
    })];
  }
});
