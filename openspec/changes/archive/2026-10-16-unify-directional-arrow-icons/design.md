# Design

## Context
See proposal and editor-ui delta. Icons are local decorative React SVGs. Existing content-folding discriminators are internal state and remain untouched.

## Decisions
Use one DirectionalArrowIcon with right/down/left/up rotations 0/90/180/270 degrees and the exact supplied path, viewBox192/512, currentColor fill and evenodd rule. Retain existing icon slot dimensions (including the40px feed control); default16px and margin-left2px. Replace old directional exports/call sites, text arrows and double-chevron rendering. Reuse the same SVG/component across disclosure states; no direction-specific path or glyph substitution. Preserve all button labels/handlers/ARIA, actual22px tree/feed controls, descendant and content folding semantics. Native select/summary indicators and non-directional icons are outside the user's clarified scope.

## Authority and sequence
Renderer-only presentation; no graph command is added by the icon change. Existing semantic user actions continue unchanged. Live demo creation uses the already running default desktop owner authenticated localhost API, validated domain requests and fresh revision per operation; no raw graph write or second owner. Each event is associated with the demo project once; queries prove the same UUIDs in both journals. Helper setup errors are operational authoring failures, not TDD evidence; retained result records successful verification. User input/documents are not overwritten.

## Scope and handoff
This new PRE is the separate phase07 handoff following the closed project/journal change. Production scope is exactly icons.tsx, main.tsx, block-content-view.tsx, project-tree.tsx and universal-field.tsx. All worker/domain/editor-core/persistence sources and prior archives are immutable dependencies. No automatic commit, next phase or forced application shutdown. Rebuild native resources after verification; reopening requires ordinary save-aware exit if the existing application remains open.

## Validation
BDD precedes production, smallest SSR geometry/orientation RED precedes shared icon implementation; real Playwright covers history/calendar/feed/tree/fields/content folding and unchanged graph snapshots. Existing folding/feed geometry/caret regressions, desktop smoke, pinned parity and pnpm verify must pass. Fresh independent PRE and POST plus actual machine gates are mandatory. Reports fingerprint immutable snapshots of mutable planning/control/tasks/documents. Failures retain separate logs; no assertion/seed/baseline weakening. No architecture decision changes.
