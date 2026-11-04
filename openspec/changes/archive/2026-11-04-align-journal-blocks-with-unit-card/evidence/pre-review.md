# Fresh PRE review — PASS

Change: align-journal-blocks-with-unit-card. Phase: 07. Reviewer: GPT-6, Codex frontier model family; exact runtime model ID unavailable. Fresh read-only reviewer context /root/unit_card_align_pre, distinct from the implementer role. No identity claim as Qwen or DeepSeek.

## Decision and bounded handoff

PRE PASS for the recorded scope. Production implementation remains conditional on actual pnpm phase:pre PASS and genuine failing SSR and browser regression evidence. This is a separately authorized bounded Phase07 checkpoint after the prior reviewed but uncommitted refine-basic-editing-blocks checkpoint, not a new roadmap phase. The latest explicit operator decision supersedes only journal selection/drag preservation. Prior change evidence, canonical specs and every other preserved path remain read-only. No commit, sync, archive or next phase is authorized.

Production scope is exactly apps/web/src/main.tsx, apps/web/src/style.css and apps/web/src/basic-block-view.tsx. Test scope is exactly tests/unit/basic-block-view.test.tsx, tests/e2e/basic-journal-blocks.spec.ts, tests/bdd/features/unit-card-journal.feature and tests/bdd/steps/unit-card-journal.steps.ts. Process scope is this new change and CURRENT_PHASE.md; wider machine-listed carry paths do not authorize edits and are constrained by the 8,287-file preservation manifest.

## Reviewed behavior and risks

The plan removes the journal choose button, its tooltip/two-stroke handle, separate gutter, selected highlight/bar, row drag/drop handlers, selection hints and App selection-driven Ctrl+Shift+Space path even with restored selection. Ordinary-page and event-field affordances remain as before; actual text selection remains available. The current App has one selection-driven global content shortcut and the current canonical day branch has the corresponding bar, selected class, row drag/drop, external native marker and handle. These paths are all explicitly covered by the plan.

The native BasicDescendantControl is reused through a typed descriptor within the same read/edit hover and underline wrapper, parents only. The internal parent marker/text layout places the marker inside the block; a shown menu spans above it and text. Leaves reserve no marker column. The 26px hierarchy indentation and ancestor guides remain. Pointer and keyboard collapse must not activate editing, change content mode or issue graph writes. The marker must not make text clicks toggle descendants. Fullscreen/content/resize/rich-save contracts and editor element/caret identity stay intact. No graph, parser, schema, authority, semantic command, dependency or public protocol change is proposed.

Existing tests are adapted only where the latest explicit user decision removes journal selection: focus the right content button for its own shortcut, assert selection absence, retain the unrelated editor/caret/snapshot/write assertions. Add stale-restored-selection inertness and ordinary-page regression. BDD plus genuine SSR/browser RED precede renderer implementation. There is no need to invent graph property behavior for a bounded presentation edit; existing structural and parity suites remain mandatory.

## Evidence and required exit

Read AGENTS.md, roadmap Phase07, quality/model policy, frozen upstream baseline and active control; reviewed new proposal/design/tasks/delta/reference and relevant canonical editor-ui/render-subscriptions requirements, the three renderer paths and existing affected tests. All 8,287 preserved hashes match. All three production and two existing test paths are byte-identical to baseline snapshots, and the new BDD paths do not yet exist. The Unit Card HTML hash matches reference.json. Frozen base d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51 and upstream pin be800f171172c259d4dd942346e4d247a0783738 stay unchanged.

Executed pnpm exec openspec validate align-journal-blocks-with-unit-card --strict: PASS. Executed pnpm check:phase-gate: PASS, with process-only core.fsmonitor=false and core.longpaths=true. No UI tests or delegation performed in this review.

Exit remains focused unit/browser regressions, new BDD, existing day/content/directional/browser-worker checks, parity, full pnpm verify, desktop build, strict all-spec validation, full preservation, readonly current-build actual-day screenshot, OpenSpec Verify, fresh POST and actual machine POST. No test tolerances, expected parity values, fixtures, seeds or baselines may change to obtain PASS. All task items must be complete before OpenSpec Verify/POST. A required failure blocks progression and requires scoped repair and fresh review.

## Fingerprint policy

Reviewed mutable planning/control artifacts are copied verbatim to reviewer-owned immutable pre-snapshots. The fingerprints attest this reviewed PLANNING package, not future task checkmarks or phase status. Production/test baselines and preserved.json remain immutable. Implementation scope expansion or material planning changes require a new fresh PRE review; snapshots are not permission to evade that rule.
