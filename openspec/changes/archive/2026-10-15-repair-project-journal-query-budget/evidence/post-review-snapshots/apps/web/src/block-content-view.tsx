import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { contentViewMode, type ContentProjection } from './block-content-folding.js';
import { RichReadonlyView } from './rich-readonly-view.js';
import { ArrowRightIcon, ChevronIcon } from './icons.js';

export function BlockContentView({ uuid, projection, folded, max, full, onToggle, onMouseDown, onActivate }: {
  uuid: string; projection: ContentProjection; folded: boolean; max: boolean; full: ReactNode;
  onToggle: () => void; onMouseDown: (event: MouseEvent<HTMLDivElement>) => void; onActivate: () => void;
}): ReactNode {
  const surface = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const mode = contentViewMode(projection, overflow, folded, false, max);
  const preview = projection.firstRow
    ? <RichReadonlyView document={{ type: 'doc', schema: 1, content: [projection.firstRow] }} />
    : projection.text || '\u00a0';
  useLayoutEffect(() => {
    const node = surface.current, measure = probe.current;
    if (!node || !measure) return;
    let alive = true;
    const check = () => {
      // Compare layout pixels on both sides (also valid with CSS zoom). The button is an overlay,
      // so its reserved space never feeds back into the classification of the original text width.
      const available = Math.max(0, node.clientWidth - 8);
      setOverflow(measure.offsetWidth > available + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(node); observer.observe(measure);
    document.fonts.addEventListener('loadingdone', check);
    void document.fonts.ready.then(() => { if (alive) check(); });
    window.addEventListener('resize', check);
    return () => { alive = false; observer.disconnect(); document.fonts.removeEventListener('loadingdone', check); window.removeEventListener('resize', check); };
  }, [projection]);
  const label = mode.compact ? 'Развернуть содержимое блока' : 'Свернуть содержимое блока';
  return <>
    <div key="read" ref={surface} id={`block-content-${uuid}`} className={`rich-block rich-readonly${mode.compact ? ' content-compact' : ''}${mode.indicator ? ' content-foldable' : ''}`} data-block={uuid} data-content-folded={mode.compact} role="textbox" aria-label="Текст блока" tabIndex={0} onMouseDown={onMouseDown} onFocus={onActivate}>{mode.compact ? <div className="content-preview-row">{preview}</div> : full}</div>
    {!projection.hasMore && projection.valid && <div ref={probe} className="rich-block content-width-probe" aria-hidden="true" inert>{preview}</div>}
    {mode.indicator && <button type="button" className="content-fold-toggle" data-testid="content-fold-toggle" data-content-target={uuid} data-indicator={mode.indicator} aria-expanded={!mode.compact} aria-controls={`block-content-${uuid}`} aria-label={label} title={`${label} (Ctrl+Shift+Space)`} onMouseDown={event => event.stopPropagation()} onClick={event => { event.preventDefault(); event.stopPropagation(); onToggle(); }} onKeyDown={event => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'Space') { event.preventDefault(); event.stopPropagation(); onToggle(); }
    }}>{mode.indicator === 'arrow-right' ? <ArrowRightIcon /> : <span className={mode.indicator === 'chevron-up' ? 'content-chevron-up' : undefined}><ChevronIcon direction="down" size={16} /></span>}</button>}
  </>;
}
