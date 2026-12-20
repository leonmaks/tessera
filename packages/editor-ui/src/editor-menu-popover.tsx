import {Children,cloneElement,isValidElement,useEffect,useId,useRef,useState,type ReactElement,type ReactNode} from 'react';
import {EditorMenuIcon,menuActionIcon} from './editor-menu-icons.js';

interface Anchor{readonly left:number;readonly right:number;readonly top:number;readonly bottom:number;}
export function menuPlacement(anchor:Anchor,width:number,height:number,viewportWidth:number,viewportHeight:number):{left:number;top:number}{
 const clamp=(n:number,max:number)=>Math.max(8,Math.min(n,max-8));
 const below=anchor.bottom+4,above=anchor.top-height-4;
 return{left:clamp(anchor.left,viewportWidth-width),top:clamp(below+height<=viewportHeight-8?below:above,viewportHeight-height)};
}

interface ItemProps{children?:ReactNode;'aria-label'?:string;title?:string;className?:string;'aria-description'?:string;}
// Add presentation only: preserve existing handlers, native fields, validation and disabled state.
function decorate(children:ReactNode):ReactNode{
 return Children.map(children,child=>{
  if(!isValidElement<ItemProps>(child)||typeof child.type!=='string')return child;
  const props=child.props,label=props['aria-label']??(typeof props.children==='string'?props.children:'');
  if(child.type==='button')return cloneElement(child as ReactElement<ItemProps>,{className:`editor-menu-action ${props.className??''}`,title:props.title||label,'aria-description':props.title||label},<><EditorMenuIcon name={menuActionIcon(label)}/><span>{label||props.children}</span></>);
  return props.children?cloneElement(child,{},decorate(props.children)):child;
 });
}

interface Props{readonly label:string;readonly icon:string;readonly children:ReactNode;readonly compact?:boolean;readonly hint?:string;}
export function EditorMenuGroup({label,icon,children,compact=true,hint}:Props):ReactNode{
 const id=useId(),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),[open,setOpen]=useState(false);
 const position=()=>{
  const popup=panel.current,trigger=button.current;if(!popup||!trigger||!popup.matches(':popover-open'))return;
  const scale=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
  popup.style.width=`${Math.min(288,(window.innerWidth-16)/scale)}px`;
  popup.style.maxHeight=`${(window.innerHeight-16)/scale}px`;
  const box=popup.getBoundingClientRect(),at=menuPlacement(trigger.getBoundingClientRect(),box.width,box.height,window.innerWidth,window.innerHeight);
  popup.style.left=`${at.left/scale}px`;popup.style.top=`${at.top/scale}px`;
 };
 useEffect(()=>{if(!open)return;position();window.addEventListener('resize',position);document.addEventListener('scroll',position,true);const observer=new ResizeObserver(position);if(panel.current)observer.observe(panel.current);observer.observe(document.documentElement);return()=>{window.removeEventListener('resize',position);document.removeEventListener('scroll',position,true);observer.disconnect();};},[open]);
 const hide=()=>{panel.current?.hidePopover();setOpen(false);};
 const close=()=>{hide();button.current?.focus({preventScroll:true});};
 return <span className={`editor-menu-group${compact?' editor-menu-group--compact':''}`} data-editor-menu-group={label}>
  <button ref={button} data-rich-menu-focus type="button" className="editor-menu-trigger" aria-label={label} aria-description={hint??label} title={hint??label} aria-haspopup="dialog" aria-controls={id} aria-expanded={open} popoverTarget={id} onMouseDown={event=>event.preventDefault()} onClick={event=>{event.preventDefault();const popup=panel.current;if(popup){popup.togglePopover();setOpen(popup.matches(':popover-open'));position();}}}><EditorMenuIcon name={icon}/><span className="editor-menu-group-label">{label}</span><svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 4 3 3 3-3"/></svg></button>
  <div ref={panel} id={id} popover="auto" role="dialog" aria-label={label} tabIndex={-1} className="editor-menu-popover" data-rich-menu-focus onToggle={event=>{if(event.target!==event.currentTarget)return;const shown=event.newState==='open';setOpen(shown);if(shown)position();}} onBlur={event=>{if(event.relatedTarget instanceof Element&&event.relatedTarget.closest('[contenteditable="true"]')&&!event.currentTarget.contains(event.relatedTarget))hide();}} onClick={event=>{if(event.target instanceof Element&&event.target.closest('button.editor-menu-action:not(:disabled)'))hide();}} onKeyDown={event=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();close();}}}>
   <div className="editor-menu-heading">{label}</div>{decorate(children)}
  </div>
 </span>;
}
