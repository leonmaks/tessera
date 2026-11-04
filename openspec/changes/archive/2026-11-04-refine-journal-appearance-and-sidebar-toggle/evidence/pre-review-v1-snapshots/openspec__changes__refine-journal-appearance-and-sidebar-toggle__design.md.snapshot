## Context
Sidebar visibility is global persisted renderer preference; widths are per-section session state. Closed sidebar currently removes the divider. Journal uses blue edges/brush,16px text and platform font list. Prior changes are immutable dependencies except the explicit superseding product decisions in proposal.md.

## Goals / Non-Goals
Deliver five requested presentation changes. Retain graph-worker authority, drafts, auto/fixed block heights, triangle/clipping behavior, resize limits/zoom and overlay navigation. No new graph state or domain commands.

## Decisions
1. Root accent token uses existing rgb(89,122,97). Block edge and fixed stroke hover/focus/drag share it; retain500ms delay/160ms fade, sidebar200ms/no delay.
2. Keep divider in side-by-side mode while closed, with14px hit region entirely after48px activity bar. Closed pointer-down cannot change width. Double-click uses existing persisted toggle; keyboard Enter/Space gives equivalent activation on focusable separator. Single click no-op. Overlay has no divider. Remember width without graph mutations.
3. Default rich/plain blocks14px, retain relative headings/code. Root single font family Inter. Bundle full normal/italic variable WOFF2 including Cyrillic from official rsms/inter commit353b61b9f4430d5f420d56605a6e7993e0941470, record hashes/provenance and unmodified OFL notice. CSS URLs bundled by Vite, public/fonts notice copied into web/desktop. Desktop adds font/woff2 MIME under existing asset containment and CSP. No installed-font/CDN dependency.
4. Keep upper-right radial ellipse110% by210px; peak rgb(231,236,228),48% at42%, transparent90%. Preserve square/full-width geometry.

## Authority / failure sequence
UI gesture -> existing renderer state setter -> optional localStorage visibility. No domain command or graph revision change. Storage failure retains in-memory usability. Editing still uses existing semantic commands/revision/draft safeguards. No distributed retry/migration. Revert scoped source/assets for rollback without touching user graph.

## Risks / Trade-offs
- Changed font metrics -> real clipping/growth/calendar/menu/zoom regressions and Cyrillic platform-font check.
- Font loading may reflow -> verify after fonts.ready and reload, rely on existing resize measurement; any broader lifecycle repair requires scope/PRE amendment.
- Closed hit area overlaps controls -> place on main side and test activity reachability.

## TDD and exit criteria
Observable BDD and smallest failing browser regression before production. Verify14px, single family, actual locally loaded normal/italic Cyrillic Inter offline, brush/accent/delay; divider custom width/double-click/single-click/reload/section/zoom/keyboard/storage/overlay and unchanged graph. Update only explicitly superseded expectations in existing tests. Focused unit/contracts, new BDD,19 journal browser cases, sidebar/menu/layout regressions, pnpm verify, pinned parity with honest test-double limitations, strict OpenSpec, desktop build and packaged font smoke must pass. Fresh PRE and actual machine PRE precede source; fresh POST and machine POST follow. No auto archive/sync/commit/next phase.
