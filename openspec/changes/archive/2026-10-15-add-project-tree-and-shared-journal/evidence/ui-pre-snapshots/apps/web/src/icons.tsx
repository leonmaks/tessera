// D3 (add-app-shell-nav-bar): stroke-based inline SVGs in the spirit of Logseq's shell controls —
// panel rectangles for the sidebar toggles, plain arrows for history, a magnifier for search and dots
// for the overflow menu. No icon dependency is added; every glyph inherits `currentColor` and is
// decorative (the buttons carry the accessible labels).

const base = {
  width: 17,
  height: 17,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

export function PanelLeftIcon() {
  return <svg {...base}><rect x="3" y="4" width="18" height="16" rx="2" /><line x1="9.5" y1="4" x2="9.5" y2="20" /></svg>;
}

export function PanelRightIcon() {
  return <svg {...base}><rect x="3" y="4" width="18" height="16" rx="2" /><line x1="14.5" y1="4" x2="14.5" y2="20" /></svg>;
}

export function ArrowLeftIcon() {
  return <svg {...base}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>;
}

export function ArrowRightIcon() {
  return <svg {...base}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>;
}

export function MagnifierIcon() {
  return <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" /></svg>;
}

export function DotsIcon() {
  return <svg {...base} fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>;
}

// refine-zoom-and-journal-pages J5/G3: the Logseq-flavoured journal glyphs — a chevron for the
// fold buttons (pointing right collapsed, down expanded), the stacked double chevron of the feed's
// «Раскрыть всё» control and the calendar sheet that precedes journal dates. Same inline-SVG
// discipline: currentColor strokes, decorative, no new dependency.
export function ChevronIcon({ direction, size = 22 }: { direction: 'right' | 'down'; size?: number }) {
  return (
    <svg {...base} width={size} height={size} style={direction === 'right' ? { transform: 'rotate(-90deg)' } : undefined}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ChevronsDownDoubleIcon({ size = 40 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size}><path d="m6 5 6 6 6-6" /><path d="m6 13 6 6 6-6" /></svg>
  );
}

export function CalendarIcon({ size = 18 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size}>
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
    </svg>
  );
}
