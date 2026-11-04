## Context
Latest operator decision; prior changes are read-only fingerprinted dependencies. Approved production scope: style.css, basic-block-geometry.ts, basic-block-view.tsx only.

## Decisions
Use the existing document separator color #e4e9de for journal vertical guides and default underline. Remove visible rounded frame border; paint single inset5px horizontal segment, retaining frame layout/radii and hit zone. Use500ms hover delay,160ms transition; no delayed exit, pointer capture/focus feedback immediate. Descendant control aligns to content-row bottom (including full text/menu states), same native Unit Card marker and keyboard actions.

DOM Range fragments are grouped into visual lines (including inline formatting). A line is retained when its visual midpoint is at or above viewport bottom, hidden when bottom crosses above midpoint; equality retains it. Derive both pale marker position and paint clip from this single choice. Clip rejected line pixels even while they geometrically overlap viewport. Keep actual chosen viewport height unchanged. Full mode removes clipping; full-edit left restore remains after final content. CSS view clipping must not edit document DOM, replace TipTap, alter selection or enqueue graph writes. Recompute via existing observer paths for content/font/width/zoom. Preserve rich/nontext fallback, empty first line and minimum-height behavior.

## Authority and failures
All values are renderer geometry only. No mutation transaction, RPC, database, dependency-direction or architecture change. Natural measurements remain unmodified; CSS clipping must not feed back into Range or scrollHeight. No node deletion, text rewrite, hidden attributes on rich nodes or per-line document edits.

## Verification
BDD delta and executable tagged wrapper before production. Small failing pure visual-line boundary/fragment/property test and real browser regression before geometry edits. CSS checked in browser alongside behavior (no mirroring unit CSS tests). Existing immediate-hover assertions updated to await delayed transition and border expectation updated only because the operator removes curled border; freeze originals. Test read/edit, above/equal/below midpoint, successive resize steps, actual paint clipping, same-line marker, mixed inline formatting, wrapped lines, zoom, hierarchy bottom alignment, short hover no flash, persistent height/editor identity/graph invariance. Full prior journal suite plus worker/ordinary/event regressions.

## Exit and rollback
Focused unit and tagged BDD/browser; pnpm verify; pnpm test:parity; strict all OpenSpec; pnpm build:desktop; preservation audit; OpenSpec Verify; fresh PRE/POST and machine transition gates. User page verification may use temporary renderer profile and read-only graph snapshot checks; no user content edits. No commit, archive, sync or next phase.
