# Design

## Context

Read roadmap phase07, relevant editor-ui contracts, baseline be800f171172c259d4dd942346e4d247a0783738, lifecycle/model policies and source/tests. User explicitly authorizes a new repair/handoff after archived section16. Initial Tessera was not running; latest built app was launched, user journal/block inspected, gracefully closed for Electron-driver measurement. Actual user snapshot revision274 unchanged. Data not saved/typed during inspection; evidence stores only shape/metrics/fingerprints, not body text.

CSS probe12variants: current display:contents keeps native caret17px vs17px; restoring inline gives17/24 and still skips blanks. Thus initial CSS-only hypothesis is rejected. Isolated native-browser-probe shows PM keydown skips every blank; bypassing only its vertical keydown visits all3 blanks, matching a plain browser contenteditable reference. Relevant local dependency source confirms vertical keydown uses ignored-node cleanup intended for service elements. This is behavioral inspection, no upstream implementation copied.

## Goals / Non-Goals

Visit each empty row bidirectionally while retaining existing font/caret fix and worker authority. No CSS/schema/data/protocol/dependency change, no coordinate engine, synthetic caret or inserted invisible canonical characters.

## Decisions

### D1 — Narrow native key ownership
Add one editor-ui extension, registered in richBlockExtensions. A ProseMirror public handleDOMEvents.keydown handler returns true ONLY for plain ArrowUp/Down, editable non-composing view, collapsed TextSelection, supported paragraph/heading/detailsSummary containing consecutive hardBreak. Ancestors may be doc/details/detailsContent only; list/table/column/blockquote/opaque cases keep existing handlers. Ctrl/Alt/Meta/Shift/AltGraph, defaultPrevented, isComposing/view.composing/keyCode229 decline; repeat remains eligible.

Returning true bypasses PM keydown cleanup WITHOUT preventDefault or event suppression: native browser performs the actual move. Use view.endOfTextblock(direction) to decline real boundaries; retain original boundary/node handlers. The attempted adjacent-break override did not fix the observed leading-row defect and will be removed after repair PRE. No coordinate engine is introduced.

RCA leading-rca.json: DOM actually reaches offset0 on ArrowUp, then PM recent-focus protection restores offset1 without a selectionUpdate. BoundaryUp was false and the handler already allowed browser default, disproving the premature-boundary hypothesis. Repair PRE R2 explicitly authorizes a selection-only companion: remember an owned Up intent per view/doc/row; in a capture-phase ownerDocument selectionchange listener (before the PM focus heuristic), accept only a collapsed native selection mapped through public view.posAtDOM to the first valid TextSelection in the same row and unchanged document. If PM state differs, dispatch only that selection with addToHistory:false. Clear intent on use, other key, pointer/blur/composition/beforeinput or doc change; require focus/editable/live view and remove listener on destroy. No document/graph transaction or private PM input-field edits. Other native movements remain observer-owned. This publishes the legitimate native start caret before a stale focus repair can overwrite it. No import from private dependency paths or copied PM algorithm.

### D2 — Preserve observable contracts
Keep previous display:contents CSS and typography command/codec/rendering unchanged. One physical key event advances one native visual row. Tests observe actual selection after each action, count canonical text+BR while ignoring service IMG, and preserve exact graph snapshots. Font14px/custom20px/zoom1.25 and section title/body covered. Unsupported/modified keys stay existing behavior, not a new navigation feature.

### D3 — Authority and mutation sequence
Navigation is view state only: event -> browser caret -> narrowly guarded start-selection publication when required -> PM observer/selection -> derived menu, with no onDraft/document/history/semantic command. The companion selection transaction changes no document and is excluded from editor history. Only deliberate test typing follows existing onDraft -> semantic block.content.set -> worker validation/atomic commit/revision/delta/ACK; rejection/stale/Retry remain untouched and existing regressions required. No second graph authority or app->graph-db dependency.

### D4 — Test/oracle evidence
First permanent RED after PRE: real PM policy/registration contract plus physical browser Up/Down expected blank positions. Pure guard/property test200cases fixed seed20261105 verifies default not prevented, no transaction/document/selection writes and excluded contexts. Real browser/native contenteditable stop sequence is an additional browser reference, not Logseq parity. Actual pinned native worker oracle on an own multiline fixture verifies exact before/undo normalized graph identities/tree/content, compared with candidate graph before/after real browser navigation. Reuse immutable existing native adapter/compiled artifact, SHA verification; no native font/keyboard equivalence claim.

### D5 — Exact scope and lifecycle
Production2files: packages/editor-ui/src/rich-vertical-navigation.ts; packages/editor-ui/src/rich-block-editor.tsx (import/registration only).
Tests8files: packages/editor-ui/src/rich-vertical-navigation.test.ts; tests/support/rich-vertical-navigation.ts; tests/e2e/rich-vertical-navigation.spec.ts; tests/desktop/rich-vertical-navigation.spec.ts; tests/bdd/features/rich-vertical-navigation.feature; tests/bdd/steps/rich-vertical-navigation.steps.ts; tests/parity/rich-vertical-navigation-invariants.test.ts; tests/fixtures/parity/rich-vertical-navigation.json.
Process: own active change/** and dated archive2026-11-05-fix-rich-editor-upward-empty-lines/**, docs/phase-control/CURRENT_PHASE.md, openspec/specs/editor-ui/spec.md. All previous archives/sources outside exact scope frozen. No dependency/lockfile/native adapter edits. Freeze current HEAD14bb4077f89d4c43be28e6ad2ed57914a8799fed as separate user-authorized base; no Git writes.

Fresh PRE and actual machinePRE before production. Semantic RED -> minimal fix -> focused tests -> actual BDD/desktop/browser/native parity -> exclusive pnpm verify and parity -> scoped Verify/fresh POST/actual machinePOST -> reviewed3ADDED spec merge/strictvalidation/actualmachinePOST -> checked archive -> separate fresh archive review; final HANDOFF_REQUIRED bothflagsfalse. User normal Tessera is reopened on target page and checked with final built code; report actual metadata and unchanged graph fingerprint. Prior archives remain read-only.

## Risks / Trade-offs

A true DOM handler means handled for PM but intentionally NOT browser-default cancellation; permanent contract checks this exact distinction. Boundary/IME/modifier/unsupported context decline must be verified. Browser line movement remains native and retains native column/selection semantics. Native Logseq graph invariants are covered; this product-specific rich UI is not represented as upstream key equivalence. No migrations or stored compatibility changes; removing extension is a UI-only rollback. Failed checks stop progression, repeated deterministic repair failure requires RCA.
