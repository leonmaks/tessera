## Context
Bounded Phase07 product styling continuation. Reference: selected Upper brush variant from tessera-block-gradients.html; explicit latest message selects this variant over previously viewed alternatives. Intensity10% follows operator preview adjustment. All prior dirty files are frozen, source baseline retained.

## Decisions
Only .basic journal selectors change. Set block frame and rich content corner radius0. Keep transparent1px frame border to avoid geometry shifts. Resize pseudo-element left/right0 and radius0; its hit zone/height/color/transition/delay unchanged. Replace only the flat block hover with radial-gradient(ellipse110%210px at100%0%, peak rgba(113,157,204,.10), intermediate rgba(113,157,204,.048)42%,transparent90%). CSS hover state remains same at all depths and read/edit; no overlay or pointer interception added. Sticky rich-toolbar retains its existing opaque surface and controls for readability. Ordinary/event fields and focus rings remain unchanged.

## Authority and failure
CSS only: no transaction, mutation, new state, persisted preference, geometry algorithm, event handler or graph ownership change. No architecture decision changes. Existing font stack remains intact.

## Verification
Before production update existing e2e assertions for0px corners, full-width rule and radial hover; run focused observable case to capture genuine RED. No new unit/property/implementation-mirroring test for reversible low-impact CSS (higher-priority developer instruction). Existing tagged BDD @journal-line-clipping runs15browser cases; all midpoint, rich document, height, keyboard, focus, cancellation, pointer and snapshot checks remain. Freeze previous expectations. Inspect actual styled1/5/30line surfaces before/after, hover off/on, width/height unchanged, screenshot. Run existing browser regressions, pnpm verify, pnpm test:parity, strict all OpenSpec, build:desktop, preservation audit, OpenSpec Verify and independent PRE/POST with actual machine gates.

## Exit and rollback
All checks green and fresh POST. Rebuild and refresh visible journal2026-10-14 via existing semantic close lifecycle. No text changes for live observation. No commit/archive/sync/next phase.
