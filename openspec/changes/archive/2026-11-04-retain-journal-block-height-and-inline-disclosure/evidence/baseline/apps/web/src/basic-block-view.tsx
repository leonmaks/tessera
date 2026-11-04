import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { basicBlockKind, cycleBasicBlock, resizeBasicBlock, type BasicBlockState } from './basic-block-presentation.js';
import type { ContentProjection } from './block-content-folding.js';
import { RichReadonlyView } from './rich-readonly-view.js';
import { DirectionalArrowIcon } from './icons.js';

export interface BasicDescendants { hasChildren: boolean; expanded: boolean; onToggle: () => void; }
export function BasicDescendantControl({ hasChildren, expanded, onToggle }: BasicDescendants): ReactNode {
  if (!hasChildren) return null;
  // Unit Card uses the browser's native details marker, including its keyboard click semantics.
  return <details className="basic-descendants" open={expanded}><summary aria-label={expanded ? 'Свернуть блок' : 'Развернуть блок'} aria-expanded={expanded} onClick={event => { event.preventDefault(); onToggle(); }} /></details>;
}

export function BasicBlockView({ uuid, projection, state, max, full, descendants, onChange, onMouseDown, onActivate, onToggleMax }: {
  uuid: string; projection: ContentProjection; state: BasicBlockState; max: boolean; full: ReactNode;
  descendants?: BasicDescendants;
  onChange: (state: BasicBlockState) => void; onMouseDown: (event: MouseEvent<HTMLDivElement>) => void; onActivate: () => void; onToggleMax: () => void;
}): ReactNode {
  const surface = useRef<HTMLDivElement>(null), probe = useRef<HTMLDivElement>(null);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const drag = useRef<{ y: number; height: number; scale: number; pointer: number } | undefined>(undefined);
  const [sizing, setSizing] = useState(false), [overflow, setOverflow] = useState(false), [line, setLine] = useState(38);
  const kind = basicBlockKind(projection, overflow);
  const mode = max || kind === 'invalid' ? 'full' : state.mode;
  const foldable = kind === 'long' || kind === 'multiline';
  const direction = mode === 'full' ? 'up' : mode === 'preview' || kind === 'multiline' ? 'down' : 'right';
  const preview = projection.firstRow ? <RichReadonlyView document={{ type: 'doc', schema: 1, content: [projection.firstRow] }} /> : projection.text || '\u00a0';
  useLayoutEffect(() => {
    const node = surface.current, measure = probe.current;
    if (!node) return;
    let alive = true;
    const check = () => {
      const style = getComputedStyle(node);
      const first = node.querySelector('.content-preview-row > :first-child');
      const rowStyle = first ? getComputedStyle(first) : style;
      const height = parseFloat(rowStyle.lineHeight) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      if (Number.isFinite(height)) setLine(Math.max(36, height));
      setOverflow(!!measure && measure.offsetWidth > Math.max(0, node.clientWidth - 8) + 1);
    };
    check();
    const observer = new ResizeObserver(check); observer.observe(node); if (measure) observer.observe(measure);
    document.fonts.addEventListener('loadingdone', check);
    void document.fonts.ready.then(() => { if (alive) check(); });
    window.addEventListener('resize', check);
    return () => { alive = false; observer.disconnect(); document.fonts.removeEventListener('loadingdone', check); window.removeEventListener('resize', check); };
  }, [projection, mode]);
  useEffect(() => {
    const stop = () => cleanup.current?.();
    window.addEventListener('blur', stop);
    return () => { window.removeEventListener('blur', stop); stop(); };
  }, []);
  const toggle = () => onChange(cycleBasicBlock(state));
  const label = mode === 'line' ? 'Показать выбранную высоту блока' : mode === 'preview' ? 'Показать полный текст блока' : 'Свернуть содержимое блока';
  return <div className="rich-block-wrap rich-block-wrap--content-view basic-block-view" data-basic-kind={kind} data-basic-mode={mode} data-basic-sizing={sizing || undefined}>
    {descendants && <BasicDescendantControl {...descendants} />}
    <div key="read" ref={surface} id={`block-content-${uuid}`} className={`rich-block rich-readonly basic-read${mode === 'line' ? ' content-compact' : ''}${foldable ? ' content-foldable' : ''}`} style={mode === 'full' ? undefined : { height: mode === 'line' ? line : Math.max(line, state.height) }} data-block={uuid} data-content-folded={mode === 'line'} role="textbox" aria-label="Текст блока" tabIndex={0} onMouseDown={onMouseDown} onFocus={onActivate}>{mode === 'line' ? <div className="content-preview-row">{preview}</div> : full}</div>
    {!projection.hasMore && projection.valid && <div className="basic-probe-clip" aria-hidden="true" inert><div ref={probe} className="rich-block content-width-probe">{preview}</div></div>}
    {foldable && !max && <button type="button" className="content-fold-toggle" data-testid="content-fold-toggle" data-content-target={uuid} data-indicator={direction === 'right' ? 'arrow-right' : direction === 'up' ? 'chevron-up' : 'chevron-down'} aria-expanded={mode !== 'line'} aria-controls={`block-content-${uuid}`} aria-label={label} title={`${label} (Ctrl+Shift+Space)`} onMouseDown={event => event.stopPropagation()} onClick={event => { event.preventDefault(); event.stopPropagation(); toggle(); }} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'Space') { event.preventDefault(); event.stopPropagation(); toggle(); } }}><DirectionalArrowIcon direction={direction} /></button>}
    {(foldable || max) && <button type="button" className="block-expand" aria-label={max ? 'Выйти из полноэкранного блока' : 'Развернуть блок на весь экран'} onClick={event => { event.preventDefault(); event.stopPropagation(); onToggleMax(); }}><DirectionalArrowIcon direction={max ? 'down' : 'up'} /></button>}
    {!max && projection.valid && <button type="button" className="basic-resize-edge" data-basic-resize={uuid} aria-label="Изменить высоту блока" aria-describedby={`resize-help-${uuid}`} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }} onPointerDown={event => {
      if (event.button !== 0 || !surface.current) return;
      event.preventDefault(); event.stopPropagation(); cleanup.current?.();
      const node = surface.current, handle = event.currentTarget;
      drag.current = { y: event.clientY, height: node.offsetHeight, scale: node.getBoundingClientRect().height / node.offsetHeight, pointer: event.pointerId };
      handle.setPointerCapture(event.pointerId); setSizing(true); document.body.classList.add('basic-block-resizing');
      cleanup.current = () => { const current = drag.current; drag.current = undefined; cleanup.current = undefined; setSizing(false); document.body.classList.remove('basic-block-resizing'); if (current && handle.hasPointerCapture(current.pointer)) handle.releasePointerCapture(current.pointer); };
    }} onPointerMove={event => { const current = drag.current; if (current && current.pointer === event.pointerId) onChange(resizeBasicBlock(current.height, event.clientY - current.y, current.scale, line)); }} onPointerUp={() => cleanup.current?.()} onPointerCancel={() => cleanup.current?.()} onLostPointerCapture={() => cleanup.current?.()} onKeyDown={event => {
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); event.stopPropagation(); onChange({ ...state, mode: event.key === 'Home' ? 'line' : 'full' }); }
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); event.stopPropagation(); onChange(resizeBasicBlock(surface.current?.offsetHeight ?? state.height, (event.key === 'ArrowDown' ? 1 : -1) * (event.shiftKey ? 3 : 1) * line, 1, line)); }
    }} />}
    {!max && projection.valid && <span className="basic-resize-help" id={`resize-help-${uuid}`}>Вверх/вниз — высота, Shift — три строки, Home — одна строка, End — весь текст.</span>}
  </div>;
}
