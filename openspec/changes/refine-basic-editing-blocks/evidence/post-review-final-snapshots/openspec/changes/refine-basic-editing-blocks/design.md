# Design

## Context

See proposal.md. `main.tsx` renders a flat UUID/depth tree and mounts only the focused TipTap editor. `BlockContentView` already projects full rich documents safely and classifies logical lines separately from browser wrapping. Existing binary folding is retained for ordinary pages and event fields. The new presentation is opted into only by the plain block list of a canonical journal day, including its nested blocks.

## Goals / Non-Goals

Preserve graph authority, draft recovery, editing/IME/caret mapping and ordinary-page behavior. Do not add a design-system dependency, replace editor core, mutate stored content for display, reseed a live day, or roll this first step into project/event field groups. Acceptance uses actual persisted 2026-10-14 data and isolated fixtures addressing that same date.

## Decisions

1. Add `basic-block-presentation.ts` as a pure renderer-only state reducer/geometry utility and `basic-block-view.tsx` as the journal presentation surface and native descendant disclosure. Reuse `projectBlockContent`, `RichReadonlyView` and `DirectionalArrowIcon`. Keep the older content view and session schema untouched. Basic view preferences are a UUID-addressed local Map in App, initialized to one-row mode with chosen height 84 CSS px; no content copies or graph revisions. State survives editing/fullscreen and subtree folding during the session; restart may reset this optional new view preference.
2. Three states: line -> preview at chosen height -> full -> line. Right/down identify the compact long/multiline case; preview points down to reveal more; full points up to collapse. Fitting short text has no right-side content/fullscreen arrow in reading mode. Fullscreen remains an independent existing action for foldable content. Editing and fullscreen temporarily show the full document, without changing the stored view preference. Manual sizing is a reading-mode operation; the focused editor remains fully readable and keeps its normal save behavior.
3. Real graph children alone get a native HTML summary triangle matching Unit Card; no fake triangle on leaf rows. The existing semantic selection/drag affordance stays accessible but becomes a non-circular gutter handle. Descendant collapse is the existing local collapsed set and does not change content mode. No child-count arrow is appended to compact basic rows. Ancestor guide spans in the flat renderer mirror depth (26px existing step); their flow follows each row so guides never create another hierarchy authority.
4. Underline/hover live on the content wrapper; top/side outlines, including editing-menu wrapper outlines, are suppressed only in basic journal rows. A 1px `#e4e9f0` bottom line matches ancestor guides. Unit Card hover is `#eef3fa`, consistent on leaves and parents. The full bottom edge is an accessible button with a generous invisible 8px pointer hit area, `ns-resize` cursor and a 4px `#285ab0` blue stroke on hover/focus/drag. No corner grip. Height changes do not move layout on hover.
5. Pointer capture handles drag outside the row. Divide pointer deltas by the measured render/CSS scale (including existing root CSS zoom), clamp to a finite [one-row minimum, 6000] CSS px range, and clean up capture/cursor on pointerup, pointercancel, lost capture, blur and unmount. Keyboard Up/Down resizes by one measured line, Shift triples the step, Home chooses line, End full. Dragging does not activate TipTap, alter selection, write graph commands or settle unrelated drafts. Parent/child rows must never overlap. Main-pane scrolling handles tall blocks; no nested block scrollbar or horizontal pane scroll is added.
6. The journal-specific content shortcut uses the same controlled reducer for one selected UUID; ambiguous selection and focused editor remain excluded. Width/font/zoom changes remeasure single-line overflow without changing data or manufacturing line breaks. Malformed rich content remains fully readable and unfurled rather than being truncated.

## Authority and failure behavior

The dependency direction stays `apps -> graph-client -> domain -> worker`. Presentation gestures update only the local Map/collapsed set; no command is sent. Editing still sends canonical `block.content.set` / `block.content.settle` through the existing serial queue and worker, which owns transactions/revisions. Rejected or stale saves retain full recoverable drafts through the existing path. No schema migration, protocol change, raw graph access or change to the pinned upstream is authorized.

## Exact scope

Production: `apps/web/src/main.tsx`, `apps/web/src/style.css`, new `apps/web/src/basic-block-presentation.ts`, new `apps/web/src/basic-block-view.tsx`.
Tests: new `tests/unit/basic-block-presentation.test.ts`, new `tests/unit/basic-block-view.test.tsx`, new `tests/e2e/basic-journal-blocks.spec.ts`, new `tests/bdd/features/basic-journal-blocks.feature`, new `tests/bdd/steps/basic-journal-blocks.steps.ts`. Scope repair R1 additionally permits only `tests/e2e/day-page-layout.spec.ts`: retain its journal padding/calendar cases, move both original bullet/22px-chevron geometry scenarios with every assertion intact to an ordinary-page fixture, and retain new journal no-bullet/native-marker coverage in the new suite. This is an explicit test alignment to the already approved journal exception, not an assertion/tolerance relaxation. Fresh R1 PRE is required before this existing test is edited.
Process: this change's artifacts/evidence, CURRENT_PHASE.md, and the exact approved canonical editor-ui delta during sync. Listed uncommitted arrow-change files/archive are read-only carried dependencies. The original 8168-file preservation manifest remains immutable historical evidence. After R1 PRE, the explicit one-file scope exception is recorded separately with its original snapshot/hash; the other 8167 files stay byte-exact. No other older test, fixture, baseline or review may change. No expected value, tolerance, parity assertion or ordinary-page production behavior is weakened.

## Validation and risks

- Browser fixture seeds three canonical rich documents and a nested chain through semantic commands at `/journal/2026-10-14`; it snapshots revision, UUIDs, hierarchy and rich payloads before/after presentation gestures.
- Permanent browser regression covers type arrows, native descendant control, equal-depth hover, 1px bottom-only lines, 4px blue resize stroke, pointer/keyboard sizing, cancellation, chosen-height cycle, independent nested visibility, editing/save/refresh preservation, main scrolling, narrow width and CSS zoom. Unit/property tests cover cycle/clamp/scale and immutability; SSR tests cover safe content, controls and leaf markers.
- Run new focused unit/browser/BDD, old content-folding and directional-arrow/journal/structure/menu suites without retries, full parity against the frozen pin, `pnpm verify`, desktop build and an actual Electron check. Use current-build evidence, honest qualifiers and fresh read-only POST; do not claim browser tests exercise an OPFS-owned React graph.
- If any required check fails, preserve RED, repair within scope and get fresh review for changed plans. If any production file outside this exact scope becomes necessary, stop and repair the plan before editing it.

## Migration Plan

No migration. Rollback restores the snapshotted renderer files and removes the journal opt-in. The external reference is copied to evidence with SHA-256; live data is inspected through the semantic owner and never rewritten to match a fixture.
