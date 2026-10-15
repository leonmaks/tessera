import { useEffect, useRef, useState } from 'react';
import { CalendarIcon } from './icons.js';
import { WORKSPACE_SECTIONS, type SectionId } from './workspace-sections.js';

export function WorkspaceActivityBar({ active, targets }: { active: SectionId; targets: Record<SectionId, string> }) {
  const [tooltip, setTooltip] = useState<SectionId>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function hide() { clearTimeout(timer.current); setTooltip(undefined); }
  function show(id: SectionId, delay: number) { hide(); timer.current = setTimeout(() => setTooltip(id), delay); }
  useEffect(() => () => clearTimeout(timer.current), []);
  return <nav className="activity-bar" aria-label="Разделы" onKeyDown={event => { if (event.key === 'Escape') { hide(); event.stopPropagation(); } }}>
    {WORKSPACE_SECTIONS.map(section => <div className="activity-item" key={section.id}>
      <a href={targets[section.id]} aria-label={section.label} aria-current={section.id === active ? 'page' : undefined}
        aria-describedby={tooltip === section.id ? `section-tip-${section.id}` : undefined}
        onMouseEnter={() => show(section.id, 300)} onMouseLeave={hide} onFocus={() => show(section.id, 0)} onBlur={hide} onClick={hide}>
        {section.icon === 'calendar' ? <CalendarIcon size={20} /> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          {section.icon === 'folder' ? <path d="M3 7V5h7l2 2h9v13H3Z" /> : <path d="M12 5v15M3 4c4-1 6 0 9 1 3-1 5-2 9-1v15c-4-1-6 0-9 1-3-1-5-2-9-1Z" />}
        </svg>}
      </a>
      {tooltip === section.id && <span role="tooltip" id={`section-tip-${section.id}`} className="activity-tooltip">{section.label}</span>}
    </div>)}
  </nav>;
}
