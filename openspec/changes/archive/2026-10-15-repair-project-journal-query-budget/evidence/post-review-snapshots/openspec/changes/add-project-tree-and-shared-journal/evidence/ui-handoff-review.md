# Fresh independent UI07 handoff planning review — FAIL

Reviewer: GPT-6 (Codex, frontier model family); precise serving identifier unavailable. Fresh read-only context `/root/project_ui_handoff`, 2026-10-15. Only this review's evidence and immutable snapshots were written. No production, test, plan, control, baseline, prerequisite or earlier review artifact was modified.

This is a separate handoff planning review of `add-project-tree-and-shared-journal`, phase07, with `PHASE_STATUS: HANDOFF_REQUIRED`, base `ff007f57ceb98d8781077014dafb220474541412` and upstream pin `be800f171172c259d4dd942346e4d247a0783738`. It is neither an implementation PRE nor a POST and confers no production, archive or next-phase authorization.

## Blocking finding UIH01

`tests/e2e/workspace-sections.spec.ts:167–175` contains the retained test **WS03 clicking Projects commits a coherent unavailable section**. After selecting Projects, it requires unavailable text in both main and navigator and disabled search. The current handoff contract admits capability-fixture injection in exactly WS07 and WS30; all other old suites/setups/assertion bodies are read-only. The planned default ready provider and active Projects search therefore make WS03 fail. Leaving Projects unavailable would instead fail PJ01 and the live-provider acceptance. No implementation satisfies both under the current exact exceptions.

Repair the planning boundary explicitly to include WS03's genuine missing-provider/capability setup, retaining all its route/current-marker/main/sidebar/disabled-search assertions byte-for-byte. The same explicit `UNKNOWN_QUERY`/unsupported workspace capability response may express its unavailable Given while preserving the ordinary editor transport. Do not weaken WS03, fabricate a persisted catalog, or broadly inject unavailability into successful-provider scenarios. Preserve this FAIL and require a fresh independent handoff review after the bounded planning repair. This finding requires no backend repair or policy/gate/baseline change.

## Reviewed feasibility and scope

The remaining proposed boundary is coherent as a planning package. The exact new paths in current control cover provider/tree/journal/card/fields/capture/view-state, direct UI support, capture invariants, unit/Playwright/Electron tests and additive routes. Accumulated composition/domain/runtime paths are frozen previous-phase dependencies, not new permission. Existing `main.tsx` owns the one pending-draft map, task queue, autosave, session writer, live-editor capture, composition completion, navigation hooks and desktop close callback; all capture wiring and close draining must extend that boundary within the admitted main/UI files.

The frozen public client has validated `workspaceIdentity`, `workspaceQuery`, `executeWorkspace`, serial transport and immutable snapshot publication. The frozen protocol provides actual version1 project/event commands, target-delta membership add/remove, coherent snapshot-bearing project/event/journal frames, explicit absence, bounded date/kind/direct/descendant scopes and typed fields/task data. The pending-intent/session ports support graph-bound seed restoration, recovery markers, matching-operation ACK removal and explicit persistence outcome. These are sufficient ports for the proposed UI; production may not introduce hidden command, planner, transport, adapter, session-codec or schema edits. If implementation exposes a real missing port, stop and obtain a separately scoped planning repair and fresh PRE.

Tree/journal/card publication must remain a single equal-revision frame, including the real ready graph UUID. Snapshot publication can precede a metadata read; the UI must retain the last good tuple and gate publication on equal revision/generation/scope rather than combine a new snapshot with old metadata. UI caches remain immutable derived frames; rich input remains only in the existing draft/session carrier. Route additions use literal UUID/date shapes through the existing common parser/trust table. Invalid/missing/group/foreign membership addresses remain non-mutating.

Capture implementation must reserve stable local seeds, create nothing until real input, freeze creation identity/payload, serialize creation before content, keep the same body/editor DOM/caret/URI across ACK, and drain input arriving during held create/later save/IME/rapid navigation/close. Lost/reversed/foreign/malformed recovery retains copyable text; storage failures stay visible. Membership retry uses the same operation identity and target delta preserving foreign C. Scalar/full-set metadata must not blindly rebase foreign changes. These are acceptance obligations requiring actual UI RED/PRE, not claims that the current application already implements them.

Canonical Notes/Minutes and project description editing reuse the actual outliner. Typed reference/task/date/time controls must not store text copies. Event pages remain ordinary pages; event timeline references are an additive projection and must not alter the legacy day-only feed, day ownership/cleanup/date namespace or manufacture virtual day UUIDs. Original editor folding/menu/geometry/caret/keyboard/scroll/lifetime rules remain.

## Acceptance and lifecycle

Independently counted the prepared and executable feature: **60 declarations, four outlines, 71 concrete examples**, byte-identical. All PJ01–PJ60 and each outline row remain mandatory, including all runtime-tagged UI outcomes. TDD maps every PJ to the original prerequisite contract and new full UI evidence. The two existing admission bindings are partial API probes and cannot stand in for observable Projects/capture acceptance. Their existing UUID/text/title/query/no-transaction assertions must be retained when extended to real UI actions. New bindings may not count undefined/import/setup errors, zero selected tests or child-process dispatch as behavior evidence.

The complete browser/worker/editor, packaged Electron/restart/close/cross-shell, property, native parity, full `pnpm verify`, OpenSpec Verify, fresh POST, actual machinePOST, exact umbrella sync/archive and final strict/audit obligations remain. Existing test-double/native/injected/retry/failure qualifications are preserved. No lifecycle step is shortened and no original aggregate failure is relabeled.

Following repaired HANDOFF PASS, only PLANNING and BDD/TDD preparation may proceed. Genuine existing-API/UI behavioral RED and complete traceability precede a separate fresh implementation PRE and actual `pnpm phase:pre`. UI production remains locked; POST/archive/nextphase remain false.

## Evidence integrity and independent checks

- All **1,354** `ui-prerequisite-preservation.json` entries independently match their actual protected source/archive paths.
- All **10** `ui-original-sources.json` entries match both current original files and immutable original snapshots.
- Archived runtime primary PRE SHA256 `232d9fb0c120f4bdce8ac0b3401cf24e7fabee3002c79fd97695c44b70174656`: **571/571** fingerprints match. Primary POST SHA256 `4880393cc1cf89ec185b069129155cda15e3399778dd803f75c5a1ce59b7d7c5`: **1,068/1,068** match. Only the leading archived carrier path is resolved; embedded snapshot paths and original reports remain unchanged.
- Runtime actual `phase-post-pass.log` reports PASS; canonical runtime12 requirements/13 scenarios and composition/domain main contracts remain protected. Runtime archived final strict30 and safe audit PASS were inspected. Prior failures, original umbrella FAIL/RED, closed reports and fixture qualifications remain preserved.
- Independent `pnpm check:phase-gate`: exit0, `IMPLEMENTATION_LOCKED: true`, `GATE_STATUS: PASS`.
- Independent `pnpm exec openspec validate add-project-tree-and-shared-journal --strict`: exit0, change valid.

Safe audit and structural OpenSpec validity do not resolve UIH01. No production test suite was executed or claimed as UI GREEN in this planning review. JSON fingerprints use immutable `ui-handoff-review-snapshots` for mutable planning/control/docs/UI source paths and actual immutable archive/protected paths for prerequisite evidence.
