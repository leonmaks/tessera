import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { basicBlockKind, basicBlockMode, resizeBasicBlock, toggleBasicBlockHeight, type BasicBlockState } from './basic-block-presentation.js';
import type { ContentProjection } from './block-content-folding.js';
import { textEndPosition } from './basic-block-geometry.js';
import { formatBlockTimestamp } from './block-timestamps.js';
import {BasicBlockMetadata,type BasicBlockMetadataProps} from './basic-block-metadata.js';

export interface BasicDescendants { hasChildren: boolean; expanded: boolean; onToggle: () => void; }
export function BasicDescendantControl({ hasChildren, expanded, onToggle }: BasicDescendants): ReactNode {
  if (!hasChildren) return null;
  return <details className="basic-descendants" open={expanded}><summary aria-label={expanded ? 'Свернуть блок' : 'Развернуть блок'} aria-expanded={expanded} onClick={event => { event.preventDefault(); onToggle(); }} /></details>;
}
export interface BasicEditing {
  content: ReactNode; menu: ReactNode; host: RefObject<HTMLDivElement | null>; handlers: HTMLAttributes<HTMLDivElement>;
}
export function BasicBlockView({ uuid, projection, state, full, descendants, editing, timestamps, metadata, actionFooter, onChange, onMouseDown, onActivate }: {
  uuid: string; projection: ContentProjection; state: BasicBlockState; full: ReactNode;
  descendants?: BasicDescendants; editing?: BasicEditing;
  timestamps?: { readonly createdAt?: number | undefined; readonly updatedAt?: number | undefined };
  metadata?:BasicBlockMetadataProps;
  actionFooter?:ReactNode;
  onChange: (state: BasicBlockState) => void; onMouseDown: (event: MouseEvent<HTMLDivElement>) => void; onActivate: () => void;
}): ReactNode {
  const frame = useRef<HTMLDivElement>(null);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const drag = useRef<{ y: number; height: number; scale: number; pointer: number } | undefined>(undefined);
  const [sizing, setSizing] = useState(false), [overflow, setOverflow] = useState(false), [line, setLine] = useState(38);
  const [revealed, setRevealed] = useState(false);
  const wasEditing = useRef(!!editing);
  useLayoutEffect(() => {
    if (wasEditing.current && !editing) setRevealed(false);
    wasEditing.current = !!editing;
  }, [!!editing]);
  const [position, setPosition] = useState({ left: 4, top: 5, clipBottom: 0 });
  const mode = projection.valid ? basicBlockMode(state, !!editing, revealed) : 'full';
  const kind = basicBlockKind(projection, overflow);
  const showRestore = revealed && state.mode === 'fixed' && !!editing && projection.valid;
  const showDisclosure = showRestore || (mode !== 'full' && overflow);
  const surface = () => frame.current?.querySelector<HTMLElement>('.basic-content-slot .rich-block');
  useLayoutEffect(() => {
    const host = frame.current;
    if (!host) return;
    let alive = true, scheduled = 0;
    const check = () => {
      scheduled = 0;
      const node = surface();
      if (!node) return;
      if (mode === 'full') node.scrollTop = 0;
      const style = getComputedStyle(node), first = node.firstElementChild;
      const rowStyle = first ? getComputedStyle(first) : style;
      const height = parseFloat(rowStyle.lineHeight) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      if (Number.isFinite(height)) setLine(Math.max(36, height));
      setOverflow(node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1);
      const next = textEndPosition(node, host, mode === 'full');
      setPosition(old => Math.abs(old.left - next.left) < .1 && Math.abs(old.top - next.top) < .1 && Math.abs(old.clipBottom - next.clipBottom) < .1 ? old : next);
    };
    const schedule = () => { if (alive && !scheduled) scheduled = requestAnimationFrame(check); };
    check();
    const resize = new ResizeObserver(schedule); resize.observe(host);
    // A fixed viewport does not resize when its font/content does; watch the natural child boxes too.
    const observeContent = () => host.querySelectorAll('.basic-content-slot .rich-block, .basic-content-slot .rich-block *').forEach(node => resize.observe(node));
    observeContent();
    const mutation = new MutationObserver(() => { observeContent(); schedule(); });
    const slot = host.querySelector('.basic-content-slot'); if (slot) mutation.observe(slot, { subtree: true, childList: true, characterData: true, attributes: true });
    const zoom = new MutationObserver(schedule); zoom.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    const styles = new MutationObserver(schedule); styles.observe(document.head, { subtree: true, childList: true, characterData: true, attributes: true });
    document.fonts.addEventListener('loadingdone', schedule);
    void document.fonts.ready.then(schedule);
    host.addEventListener('scroll', schedule, true); host.addEventListener('toggle', schedule, true);
    window.addEventListener('resize', schedule);
    return () => { alive = false; cancelAnimationFrame(scheduled); resize.disconnect(); mutation.disconnect(); zoom.disconnect(); styles.disconnect(); document.fonts.removeEventListener('loadingdone', schedule); host.removeEventListener('scroll', schedule, true); host.removeEventListener('toggle', schedule, true); window.removeEventListener('resize', schedule); };
  }, [projection, mode, state.height, !!editing]);
  useEffect(() => {
    const stop = () => cleanup.current?.();
    window.addEventListener('blur', stop);
    return () => { window.removeEventListener('blur', stop); stop(); };
  }, []);
  const change = (next: BasicBlockState) => { setRevealed(false); onChange(next); };
  const toggleHeight = () => change(toggleBasicBlockHeight(state));
  const label = showRestore ? 'Вернуть выбранную высоту блока' : 'Показать полный текст блока';
  const time = (value: number | undefined) => {
    const formatted = formatBlockTimestamp(value);
    return value === undefined || formatted === '—' ? '—' : <time dateTime={new Date(value).toISOString()}>{formatted}</time>;
  };
  return <div {...editing?.handlers} ref={node => { frame.current = node; if (editing) editing.host.current = node; }} className={`rich-block-wrap basic-block-view${editing?.menu ? ' rich-block-wrap--menu' : ''}`} data-basic-kind={kind} data-basic-mode={mode} data-basic-height-mode={state.mode} data-basic-sizing={sizing || undefined}>
    {editing?.menu}
    <div id={`block-content-${uuid}`} className="basic-content-slot" style={{ '--basic-clip-bottom': `${position.clipBottom}px`, '--basic-height': mode === 'full' ? 'auto' : `${mode === 'line' ? line : Math.max(line, state.height)}px` } as CSSProperties}>
      {editing ? editing.content : <div className="rich-block rich-readonly basic-read" data-block={uuid} data-content-folded={mode === 'line'} role="textbox" aria-label="Текст блока" tabIndex={0} onMouseDown={onMouseDown} onFocus={onActivate}>{full}</div>}
    </div>
    <div className="basic-block-controls" contentEditable={false}>
      {descendants && <BasicDescendantControl {...descendants} />}
      {metadata&&<BasicBlockMetadata {...metadata}/>}
      {actionFooter}
      <span className="basic-block-timestamps"><span>Создан: {time(timestamps?.createdAt)}</span><span>Изменен: {time(timestamps?.updatedAt)}</span></span>
    </div>
    {showDisclosure && <details className="basic-text-disclosure" style={{left:position.left,top:position.top}}><summary data-direction={showRestore ? 'left' : 'right'} aria-label={label} title={label} aria-expanded={mode === 'full'} aria-controls={`block-content-${uuid}`} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }} onClick={event => { event.preventDefault(); event.stopPropagation(); setRevealed(!showRestore); }} /></details>}
    {projection.valid && <button type="button" className="basic-resize-edge" data-basic-resize={uuid} aria-label="Изменить высоту блока" aria-describedby={`resize-help-${uuid}`} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }} onDoubleClick={event => { event.preventDefault(); event.stopPropagation(); toggleHeight(); }} onPointerDown={event => {
      const node = surface(); if (event.button !== 0 || !node) return;
      event.preventDefault(); event.stopPropagation(); cleanup.current?.();
      const handle = event.currentTarget;
      drag.current = { y: event.clientY, height: node.offsetHeight, scale: node.getBoundingClientRect().height / node.offsetHeight, pointer: event.pointerId };
      handle.setPointerCapture(event.pointerId); setSizing(true); document.body.classList.add('basic-block-resizing');
      cleanup.current = () => { const current = drag.current; drag.current = undefined; cleanup.current = undefined; setSizing(false); document.body.classList.remove('basic-block-resizing'); if (current && handle.hasPointerCapture(current.pointer)) handle.releasePointerCapture(current.pointer); };
    }} onPointerMove={event => { const current = drag.current; if (current && current.pointer === event.pointerId && Math.abs(event.clientY - current.y) > 2) change(resizeBasicBlock(current.height, event.clientY - current.y, current.scale, line)); }} onPointerUp={() => cleanup.current?.()} onPointerCancel={() => cleanup.current?.()} onLostPointerCapture={() => cleanup.current?.()} onKeyDown={event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); toggleHeight(); }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); event.stopPropagation(); if (event.key === 'Home') change({ ...state, mode: 'auto' }); else setRevealed(true); }
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); event.stopPropagation(); change(resizeBasicBlock(surface()?.offsetHeight ?? state.height, (event.key === 'ArrowDown' ? 1 : -1) * (event.shiftKey ? 3 : 1) * line, 1, line)); }
    }} />}
    <span className="basic-resize-help" id={`resize-help-${uuid}`}>{state.mode === 'fixed' ? 'Фиксированная высота.' : 'Автоматическая высота: одна строка при чтении, весь текст при редактировании.'} Двойной клик или Enter — автоматическая / фиксированная высота. Вверх/вниз — высота, Shift — три строки, Home — автоматическая, End — весь текст.</span>
  </div>;
}
