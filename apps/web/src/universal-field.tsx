import type { ReactNode } from 'react';
import { DirectionalArrowIcon } from './icons.js';
export function UniversalField({ label, fieldKey, expanded, change, children, summary }: {
  label: string; fieldKey: string; expanded: boolean; change(expanded: boolean): void; children: ReactNode; summary?: string;
}) {
  return <section className="universal-field" data-field-root={fieldKey}>
    <button className="field-heading" aria-label={`${expanded?'Свернуть':'Развернуть'} поле ${label}`} aria-expanded={expanded} aria-controls={`field-${fieldKey}`} onClick={()=>change(!expanded)}>
      <DirectionalArrowIcon direction={expanded?'down':'right'} /><strong>{label}</strong>{!expanded&&summary&&<span className="field-summary">{summary}</span>}
    </button><div id={`field-${fieldKey}`} hidden={!expanded}>{children}</div>
  </section>;
}
