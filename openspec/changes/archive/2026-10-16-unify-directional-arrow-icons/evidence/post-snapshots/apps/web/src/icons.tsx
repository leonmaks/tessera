// D3 (add-app-shell-nav-bar): stroke-based inline SVGs in the spirit of Logseq's shell controls —
// panel rectangles for the sidebar toggles, a magnifier for search and dots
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

/** One operator-selected geometry; direction changes rotate the same SVG node. */
export function DirectionalArrowIcon({ direction = 'right', size = 16 }: { direction?: 'right' | 'down' | 'left' | 'up'; size?: number }) {
  const rotation = { right: 0, down: 90, left: 180, up: 270 }[direction];
  return <svg aria-hidden="true" focusable="false" version="1.1" viewBox="0 0 192 512" fill="currentColor" width={size} height={size} className="h-4 w-4 directional-arrow" data-direction={direction} style={{ display: 'inline-block', marginLeft: 2, flexShrink: 0, transform: `rotate(${rotation}deg)` }}><path d="M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z" fillRule="evenodd" /></svg>;
}

export function MagnifierIcon() {
  return <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" /></svg>;
}

export function DotsIcon() {
  return <svg {...base} fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>;
}

export function CalendarIcon({ size = 18 }: { size?: number }) {
  return (
    <svg {...base} width={size} height={size}>
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
    </svg>
  );
}
