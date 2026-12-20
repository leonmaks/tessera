import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {BLOCK_ACTIONS,resolveBlockShortcut,type BlockAction} from './block-actions.js';
import {BasicBlockMetadata,type BasicBlockMetadataProps} from './basic-block-metadata.js';
import {DotsIcon} from './icons.js';
import {clampPopoverPosition} from './popover-position.js';

export interface BlockActionOptions {canIndent:boolean;canOutdent:boolean;canMoveUp:boolean;canMoveDown:boolean;descendants:number;canUndo:boolean;disabled:boolean;onAction:(action:BlockAction)=>Promise<void>;}
export function BlockActionScope({uuid,options,children,journal}:{journal?:{open:()=>void;path:boolean;metadata:BasicBlockMetadataProps}|undefined;uuid:string;options:BlockActionOptions;children:(footer:ReactNode)=>ReactNode}){
 const scope=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),prior=useRef<HTMLElement|null>(null),selection=useRef<Range|null>(null),point=useRef<{left:number;top:number}|null>(null);
 const [open,setOpen]=useState(false),[confirm,setConfirm]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState('');
 const running=useRef(false),lastAction=useRef<BlockAction>('after'),latest=useRef(options);latest.current=options;
 const focusAfter=useRef<'return'|'retry'|null>(null);
 const unavailable=(action:BlockAction)=>options.disabled||pending||(action==='indent'&&!options.canIndent)||(action==='outdent'&&!options.canOutdent)||(action==='moveUp'&&!options.canMoveUp)||(action==='moveDown'&&!options.canMoveDown)||(action==='undo'&&!options.canUndo);
 const rememberFocus=()=>{prior.current=document.activeElement instanceof HTMLElement?document.activeElement:null;const s=document.getSelection();selection.current=prior.current?.isContentEditable&&s?.rangeCount?s.getRangeAt(0).cloneRange():null;};
 const restoreFocus=()=>{const target=prior.current?.isConnected?prior.current:trigger.current;target?.focus({preventScroll:true});if(selection.current&&target?.isContentEditable&&selection.current.startContainer.isConnected){const s=document.getSelection();s?.removeAllRanges();s?.addRange(selection.current);}};
 const close=(restore=true)=>{if(running.current)return;setOpen(false);setConfirm(false);point.current=null;if(restore)restoreFocus();};
 useLayoutEffect(()=>{if(pending||!focusAfter.current)return;const target=focusAfter.current;focusAfter.current=null;if(target==='retry'&&open)panel.current?.querySelector<HTMLButtonElement>('.block-action-error button')?.focus();else if(target==='return'&&!open)restoreFocus();},[pending,open,error]);
 const show=(at?:{left:number;top:number})=>{
  if(running.current||options.disabled||scope.current?.querySelector('[role=dialog]:popover-open'))return;
  rememberFocus();point.current=at??null;setError('');setConfirm(false);setOpen(true);document.dispatchEvent(new CustomEvent('tessera:block-menu-open',{detail:uuid}));
 };
 const perform=async(action:BlockAction,confirmed=false)=>{
  if(running.current||unavailable(action))return;
  if(action==='delete'&&options.descendants&&!confirmed){if(!open)rememberFocus();lastAction.current=action;setError('');setConfirm(true);setOpen(true);return;}
  running.current=true;lastAction.current=action;setPending(true);setError('');
  try{await latest.current.onAction(action);if(action==='undo'&&open)focusAfter.current='return';setOpen(false);setConfirm(false);point.current=null;}
  catch(e){focusAfter.current='retry';setOpen(true);setError(e instanceof Error?e.message:'Не удалось выполнить действие. Повторите.');}
  finally{running.current=false;setPending(false);}
 };
 useLayoutEffect(()=>{
  if(!open)return;const popup=panel.current,button=trigger.current;if(!popup||!button)return;
  const place=()=>{const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1,width=Math.min(340,window.innerWidth/zoom-16);popup.style.width=`${width}px`;popup.style.maxHeight=`${window.innerHeight/zoom-16}px`;const rect=button.getBoundingClientRect(),height=popup.getBoundingClientRect().height/zoom,requested=point.current??{left:(rect.right/zoom)-width,top:rect.bottom/zoom+4};const position=clampPopoverPosition(requested,width,height,window.innerWidth/zoom,window.innerHeight/zoom);popup.style.left=`${position.left}px`;popup.style.top=`${position.top}px`;};
  popup.showPopover();place();popup.querySelector<HTMLButtonElement>(':scope > button:not(:disabled),.block-actions-confirm button')?.focus({preventScroll:true});
  const resize=new ResizeObserver(place);resize.observe(popup);const mutation=new MutationObserver(place);mutation.observe(document.documentElement,{attributes:true,attributeFilter:['style']});window.addEventListener('resize',place);document.addEventListener('scroll',place,true);
  return()=>{resize.disconnect();mutation.disconnect();if(popup.matches(':popover-open'))popup.hidePopover();window.removeEventListener('resize',place);document.removeEventListener('scroll',place,true);};
 },[open,confirm]);
 useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!panel.current?.contains(e.target)&&!trigger.current?.contains(e.target)&&!panel.current?.querySelector('[role=dialog]:popover-open'))close(false);};const other=(e:Event)=>{if((e as CustomEvent<unknown>).detail!==uuid)close(false);};document.addEventListener('pointerdown',outside,true);document.addEventListener('tessera:block-menu-open',other);return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('tessera:block-menu-open',other);};},[open,uuid]);
 // Bind to the existing block root: even display:contents would break the shipped direct-child CSS.
 useLayoutEffect(()=>{
  const node=trigger.current?.closest<HTMLDivElement>('.rich-block-wrap');scope.current=node??null;if(!node)return;
  const context=(event:MouseEvent)=>{if(!(event.target instanceof Element)||event.target.closest('[role=menu],[role=alertdialog],[role=dialog]')||!event.target.closest('.journal-bullet,.block-action-footer'))return;event.preventDefault();event.stopPropagation();const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;show({left:event.clientX/zoom,top:event.clientY/zoom});};
  const key=(event:KeyboardEvent)=>{if(!(event.target instanceof Element)||event.target.closest('input,textarea,select,[role=dialog],[role=menu],[role=alertdialog]')||node.querySelector('[role=dialog]:popover-open'))return;const action=resolveBlockShortcut(event);if(!action)return;event.preventDefault();event.stopPropagation();if(action==='undo'){const editor=event.target.closest('[contenteditable=true]');if(editor&&!editor.dispatchEvent(new Event('tessera:undo-paste',{cancelable:true})))return;}if(action==='menu')show();else void perform(action);};
  node.addEventListener('contextmenu',context);node.addEventListener('keydown',key,true);return()=>{node.removeEventListener('contextmenu',context);node.removeEventListener('keydown',key,true);};
 });
 const footer=<span className="block-actions-slot"><button ref={trigger} type="button" className={journal?"journal-bullet":"block-actions-trigger"} data-path={journal?.path||undefined} aria-label={journal?"Открыть блок в отдельной вкладке":"Действия блока"} aria-haspopup="menu" aria-expanded={open} title={journal?"Открыть блок · ПКМ или Shift+F10 — действия блока":"Действия блока · Shift+F10 · ПКМ по нижней панели"} disabled={options.disabled||pending} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(journal){if(open)close(false);journal.open();}else if(open)close();else show();}}>{!journal&&<DotsIcon/>}</button>
 {(open||journal)&&<div ref={panel} hidden={!open} popover="manual" className="block-actions-menu" role={!open?undefined:confirm?'alertdialog':'menu'} aria-label={confirm?'Удаление блока':'Действия блока'} aria-busy={pending} onKeyDown={event=>{
  if(event.target instanceof Element && event.target.closest('.basic-block-metadata') && (event.code!=='Escape'||panel.current?.querySelector('[role=dialog]:popover-open')))return;
  if(event.code==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
  if(event.code==='Tab'){
   const type=panel.current?.querySelector('select');
   if(type&&!confirm&&event.shiftKey){event.preventDefault();type.focus();return;}
   close(false);return;
  }
  if(resolveBlockShortcut(event.nativeEvent)==='undo'){event.preventDefault();event.stopPropagation();void perform('undo');return;}
  const buttons=[...panel.current!.querySelectorAll<HTMLButtonElement>('button[role=menuitem]:not(:disabled)')];if(!buttons.length)return;let index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  if(event.code==='ArrowDown')index=(index+1)%buttons.length;else if(event.code==='ArrowUp')index=(index-1+buttons.length)%buttons.length;else if(event.code==='Home')index=0;else if(event.code==='End')index=buttons.length-1;else return;event.preventDefault();event.stopPropagation();buttons[index]?.focus();
 }}>
 {journal&&<div hidden={confirm} className="journal-type"><span>Тип блока</span><BasicBlockMetadata {...journal.metadata}/></div>}
 {confirm?<><p>Удалить блок и вложенные блоки: {options.descendants}?</p><div className="block-actions-confirm"><button type="button" disabled={pending} onClick={()=>close()}>Отмена</button><button type="button" className="danger" disabled={pending} onClick={()=>void perform('delete',true)}>Удалить</button></div></>:open&&BLOCK_ACTIONS.map(action=><button key={action.id} type="button" role="menuitem" data-block-action={action.id} aria-label={action.label} className={action.id==='delete'?'danger':undefined} disabled={unavailable(action.id)} title={`${action.label} · ${action.shortcut}`} onClick={()=>void perform(action.id)}><span>{action.label}</span><kbd>{action.shortcut}</kbd></button>)}
 {error&&<div className="block-action-error" role="alert"><span>{error}</span><button type="button" disabled={pending} onClick={()=>void perform(lastAction.current,confirm)}>Повторить</button></div>}
 </div>}</span>;
 return children(footer);
}
