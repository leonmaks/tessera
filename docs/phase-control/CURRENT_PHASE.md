# Tessera Phase Control

# Bootstrap change `phase-quality-gates` was archived on 2026-09-29 by explicit
# operator exception; see its evidence/operator-archival-decision-2026-09-29.md.
# The machine phase:post result for that bootstrap change remains FAIL by design
# (missing PRE report, reviewer below tier 4) and is retained as honest evidence.
# CI keeps using audit mode only.
#
# Since 2026-09-29 the review policy allows a single-model stack (DeepSeek tier 3)
# to both implement and validate a phase in a fresh read-only context; see
# openspec/changes/archive/2026-09-29-harden-phase-gates/evidence/operator-self-review-decision-2026-09-29.md.
#
# `harden-phase-gates` was archived on 2026-09-29 (operator exception, parity env-blocker);
# see openspec/changes/archive/2026-09-29-harden-phase-gates/evidence/operator-archival-decision-2026-09-29.md.
# Its machine phase:pre and phase:post both passed GATE_STATUS: PASS under the revised policy.
#
# `import-export` (Phase 08) was archived on 2026-10-07 after a green machine phase:post
# (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-07-import-export/evidence/post-implementation-gate.json.
# Control hands off to `complete-roadmap-features` as the active carrier for Phase 09.
#
# This repository is locked for handoff. No product implementation is authorized
# until the active change records an eligible PRE PASS.
#
# On 2026-10-07 control hands off to `phase-10-plugin-compatibility` as the
# active carrier for Phase 10 (plugin compatibility). The previous carrier
# `complete-roadmap-features` (Phase 09) had all its own tasks closed with two
# preserved environment blockers (UPSTREAM_PARSER_ORACLE_MISSING, cross-shell
# chromium) recorded in the verification ledger; see its 9.3 archive decision
# and `openspec/changes/phase-10-plugin-compatibility/evidence/handoff-pre-decision-2026-10-07.md`.
#
# `phase-10-plugin-compatibility` (Phase 10) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see openspec/changes/archive/2026-10-07-phase-10-plugin-compatibility/evidence/post-implementation-gate.json.
#
# On 2026-10-07 control hands off to `phase-11-desktop-cli-runtime` as the
# active carrier for Phase 11 (Desktop/CLI runtime). The handoff planning
# checkpoint (proposal, delta desktop-cli-runtime spec, design, tasks) is
# committed; see
# openspec/changes/phase-11-desktop-cli-runtime/evidence/handoff-pre-decision-2026-10-07.md.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-11-desktop-cli-runtime` (Phase 11) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see openspec/changes/archive/2026-10-07-phase-11-desktop-cli-runtime/evidence/post-implementation-gate.json.
#
# On 2026-10-07 control hands off to `phase-12-rtc-sync` as the active carrier for
# Phase 12 (RTC/sync). Phase 12 formalizes and archives the already-implemented
# ordered-sync capability carried forward through `complete-roadmap-features`
# (tasks 8.1/8.2, tagged `@phase-12`): sync-protocol/client/runtime with ordered
# server `t` positions, stale push/rebase/retry, ephemeral presence, snapshots and
# checksums, and partial-success reporting. The `sync` and `rtc-sync` main specs
# already encode the Phase 12 contract, so this change is `skip_specs: true`.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-12-rtc-sync` (Phase 12) was archived on 2026-10-07 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model
# policy; see
# openspec/changes/archive/2026-10-07-phase-12-rtc-sync/evidence/post-implementation-gate.json.
# Control is now locked for handoff to Phase 13 (remote-api). The next phase SHALL
# NOT start automatically: it requires a separate handoff checkpoint that opens
# the Phase 13 OpenSpec change and records a valid PRE PASS.
#
# On 2026-10-07 control hands off to `phase-13-remote-api` as the active carrier
# for Phase 13 (Remote semantic API and hardening). The transport-neutral
# fail-closed semantic gate (`createRemoteApi`, `packages/remote-api`) is already
# green via `complete-roadmap-features` tasks 8.3/8.4/8.5 (tagged `@phase-13`);
# this change ships the missing versioned HTTP transport (`POST /api/v1/graph`), a
# served OpenAPI contract, and OpenAPI/contract + security-failure tests that close
# the Phase 13 roadmap exit ("OpenAPI/contract tests"). The `remote-semantic-api`
# main spec gains an ADDED "Versioned HTTP transport" requirement.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-13-remote-api` (Phase 13) was archived on 2026-10-07 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model
# policy; see
# openspec/changes/archive/2026-10-07-phase-13-remote-api/evidence/post-implementation-gate.json.
# The `remote-semantic-api` main spec absorbed the ADDED "Versioned HTTP transport"
# requirement (specsUpdated: 1 added).
#
# Status of the 13-phase implementation roadmap: all 13 phases' implementation code
# is delivered and each phase carrier is archived. This is NOT a claim of full
# upstream-execution qualification: the ledger's roadmap inventory still lists an
# open exit gate per phase, most with only test-double/source-inspection evidence
# (`compatible: false`), and the upstream-execution requirement remains non-executable
# for the closed realtime/service adapter surfaces. Two environment blockers remain
# unresolved and are preserved as gates, not relabelled as compatibility: Phase 03
# `UPSTREAM_PARSER_ORACLE_MISSING` and the `cross-shell.spec.ts` chromium dependency.
# The `complete-roadmap-features` carrier (Phase 09) therefore remains ACTIVE and is
# NOT archived until those blockers are resolved (fresh phase:pre/phase:post would then
# be required).
#
# On 2026-10-07 the operator decided to extend the roadmap with Phase 14 (rich block
# editor core, J01 contract delta) over the already-implemented Phase 07 rich-block
# editor. This is a narrow honest delta: unknown-node opaque persistence, codec
# round-trip losslessness, editor-adapter logical selection mapping by ID/position,
# and an explicit block-tree vs inner-content separation contract. It does not
# re-create existing rich-content handling. Control hands off to `phase-14-rich-block-editor-core`
# as the active carrier for Phase 14. No implementation is authorized until this change
# records an eligible PRE PASS.
#
# `phase-14-rich-block-editor-core` (Phase 14) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see
# openspec/changes/archive/2026-10-07-phase-14-rich-block-editor-core/evidence/post-implementation-gate.json.
# The `editor-ui` and `parser-references` main specs absorbed the ADDED requirements
# (opaque persistence, codec losslessness, logical selection; inner list markers and
# code fences stay block content — specsUpdated: 4 added). Phase 14 is the final phase
# of the roadmap (13 phases + the operator-extended Phase 14); no Phase 15 is authorized
# and no next change is open. Following the Phase 13 archive precedent (875b025), control
# returns to HANDOFF_REQUIRED with ACTIVE_CHANGE still naming the archived change; in this
# terminal state `check:phase-gate` reports FAIL only because the archived change no longer
# lives under openspec/changes/ — an expected state, not a Phase 14 regression.
#
# On 2026-10-07 the operator closed every remaining active historical change (carriers outside
# the current Phase 14 control) by operator archival decisions, documented in each change's
# evidence/operator-archival-decision-2026-10-07.md:
#   - fix-global-spec-validation   (doc-only; skip_specs)
#   - complete-roadmap-features   (overturns task 9.3 "keep ACTIVE"; two env gates preserved)
#   - working-editor              (delivery task 3.1 completed+evidenced)
#   - electron-desktop-client     (exit-audit task 5.2 completed+evidenced)
#   - restore-upstream-parity-oracles (operator exception: DB half real compatible:true;
#     parser half deferred/unimplementable, archived --skip-specs so the unfulfilled
#     'Pinned parser reference oracle' requirement is NOT synced into a main spec)
# openspec/changes/ now holds only archive/ plus one planning handoff: `restore-parser-oracle`
# (the deferred parser-half of the parity oracles, opened 2026-10-07 as a draft only). It has open
# tasks, is NOT an active carrier, authorizes nothing, and will not start until the Maven/PKIX
# environment blocker is resolved. The two environment gates (UPSTREAM_PARSER_ORACLE_MISSING,
# cross-shell.spec.ts chromium) remain OPEN and are recorded in docs/source-map.md +
# docs/VERIFICATION-LEDGER.md; closing the carriers did not mark them resolved. Phase 15 is not
# authorized; ACTIVE_CHANGE still names the archived Phase 14 change, so the machine phase-gate has
# nothing runnable to check (check:phase-gate FAILs on "active OpenSpec change does not exist") — the
# expected terminal end-of-roadmap state.
# On 2026-10-07 the operator chose the release-scope qualification path over the long-tail
# upstream-qualification path, and control hands off to `qualify-release-scope-evidence` as the active
# carrier with ACTIVE_PHASE CONTROL (cross-phase harness/evidence work; the CONTROL phase value and its
# DeepSeek policy precedent is the archived `harden-phase-gates` change). The carrier closes the last red
# executable gate — the `@electron-desktop` cross-shell acceptance, red since task 7.3 because
# `tests/desktop/cross-shell.spec.ts` launches a Playwright-bundled Chromium that this host cannot download
# (`%LOCALAPPDATA%\ms-playwright` holds only `.links`) — by resolving the web engine explicitly
# (`TESSERA_BROWSER_CHANNEL`, default `msedge`; the same installed-Edge approach `playwright.config.ts` already
# uses for `tests/e2e`, where the channel is hardcoded rather than read from the environment — that config is
# outside this change and was not modified) and failing loudly when no engine resolves instead of skipping.
# It additionally repairs the
# evidence-documentation drift: `docs/COMPATIBILITY-MATRIX.md` still carries the 2026-09-15 note claiming zero
# verified upstream parity fixtures while the ledger records three real `upstream-execution` rows
# (`properties-classes`, `tasks-journals`, `query-engine`), and adds the missing Phase 10–14 sections plus a
# per-level release-scope record. This carrier creates NO new upstream-execution evidence and relabels
# NOTHING: `UPSTREAM_PARSER_ORACLE_MISSING` stays open and carried by the still-blocked
# `restore-parser-oracle` planning handoff, and the recorded non-executable exits of Phases 08 and 10–14 stay
# open exit gates. No implementation is authorized until this change records an eligible PRE PASS.
#
# `qualify-release-scope-evidence` (CONTROL) was archived on 2026-10-08 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-08-qualify-release-scope-evidence/evidence/post-implementation-gate.json.
# All three capabilities synced (+4 added / ~1 modified / -1 removed; the retired Enter-split requirement was
# visibly removed, not swallowed). The end-of-roadmap terminal FAIL state resumed afterwards — ACTIVE_CHANGE
# naming the archived change — and stood until the next handoff below.
# On 2026-10-08 control hands off to `fix-interior-edit-linebreak` as the active corrective carrier for the
# open finding `TESSERA-INTERIOR-EDIT-LINEBREAK` (docs/VERIFICATION-LEDGER.md open-findings table). The
# operator decision of 2026-10-07 recorded the finding without repair and required exactly this dedicated
# product change; the defect was re-confirmed live on 901be5f during planning (interior Delete at a
# DOM-proven caret persists an extra line break; byte-exact transcripts in the change proposal).
# `fix-interior-edit-linebreak` was archived on 2026-10-08 after a green machine phase:post
# (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-08-fix-interior-edit-linebreak/evidence/post-implementation-gate.json.
# The editor-ui spec synced ~1 modified (the MODIFIED `Local editor persists actual text and structure`
# requirement now carries both new scenarios); the `Keyboard editing` scenario stayed intact. The change
# closed `TESSERA-INTERIOR-EDIT-LINEBREAK` in the ledger's repaired-findings record (fix 5222c03, red
# baseline 4d45b2c). The end-of-roadmap terminal FAIL state now resumes — ACTIVE_CHANGE naming the archived
# change — and is unrepaired per the established terminal-state rule; `restore-parser-oracle` remains the
# only planning handoff, carrying `UPSTREAM_PARSER_ORACLE_MISSING`.
# On 2026-10-08 the operator directed a corrective batch over the editing surface and explicitly chose
# the standard carrier path (OpenSpec change + fresh PRE review) instead of unauthorised direct edits.
# Control hands off to `fix-rich-save-boundary-and-layout` as the active corrective carrier for the defects
# whose mechanism is already pinned by executed evidence on 3ffb016:
#   (a) the editor can produce marks the canonical document rejects — measured `link`/`code` PARSE=rejected
#       ("Invalid rich block document: content.0 Invalid input"); `block.content.set` calls parseRichDocument
#       inside the command handler (packages/graph-worker/src/editor-runtime.ts:88), so the commit is rejected
#       forever, the close handshake reports { dirty: true, saved: false } (apps/web/src/main.tsx:116),
#       closeDecision returns false (packages/desktop-cli-runtime/src/desktop-policy.ts:6-10) and
#       requestClose() returns at apps/desktop/src/main.ts:43 while the dialog itself never states the reason
#       (:40) — the renderer does show a raw role="alert" and "Не сохранять" still works, which is exactly why
#       this is repairable reporting plus a schema/extension mismatch rather than a lost-data bug. This is the
#       operator-reported "Сохранить does not close the app".
#   (b) opaque node kinds lose their descendant text because renderBlock returns "" for unknown types
#       (measured: bulletList PARSE=accepted with PLAINTEXT=[]), so the toolbar's own list control empties
#       :outliner/content, search and the read-only view.
#   (c) `.block-row.max{position:fixed;inset:0;z-index:50;align-items:center}` has no overflow anywhere in the
#       subtree: an expanded long block is clipped top and bottom with no scroll possible, the page chrome is
#       covered, and the format toolbar at top:-38px buries the collapse control off-screen.
#   (d) the page column is capped by .document{max-width:910px} and .block-row.max .rich-block-wrap{max-width:920px}.
#   (e) the journal day title is built with toLocaleDateString('ru-RU', … long …) (apps/web/src/main.tsx:81);
#       openspec/specs/tasks-journals/spec.md permits any presentation because identity stays canonical by date.
# Deliberately deferred to a SEPARATE follow-on handoff, not widened into this one: debounced autocommit of
# drafts and draft persistence, window bounds / last page / focus / selection restore, Ctrl+wheel zoom and a
# settings store (these need a desktop-cli-runtime delta and a new settings surface), and the rich-fidelity
# feature set (rich render of read-only blocks, markdown on paste, tables, link as a rich-document entity,
# GFM output of documentToMarkdown). The save/cancel/discard close choice is NOT removed: desktop-cli-runtime
# still requires it and this carrier keeps it as a safety net while making a refused close explainable.
# On 2026-10-08 control hands off to `harden-review-tier-2-eligibility` (ACTIVE_PHASE CONTROL), a
# process-control carrier created on explicit operator decision («Объём правки: Глобально, все фазы»):
# the required review class is lowered from DeepSeek tier 3 to the honestly available Qwen tier 2, for all
# phases and CONTROL, until a reviewer honestly attests stronger. Both fresh read-only PRE attempts for
# `fix-rich-save-boundary-and-layout` honestly self-attested below tier 3 and could therefore be neither
# booked nor re-labelled as gate evidence — the same unreachable-wall defect that the archived
# `harden-phase-gates` fixed for the tier-4 requirement on 2026-09-29, extended here by the operator. The
# decision file is openspec/changes/harden-review-tier-2-eligibility/evidence/operator-review-tier-decision-2026-10-08.md;
# every other fail-closed review mechanic (fresh-read-only context, non-empty SHA-256 fingerprints,
# preconditions/postconditions, OpenSpec Verify, machine audit, parity, scope drift) is retained.
# Ordering note, stated plainly: while `PHASE_POLICY[*].review` still demanded tier 3, no honest reviewer on
# this host could produce this carrier's own PRE, so the policy edit is itself the implementation under
# review — exactly the shape archived `harden-phase-gates` used. The red unit/BDD baseline, the `PHASE_POLICY`
# edit and the documentation sync are reviewed by the fresh read-only PRE booked by this carrier after the
# script no longer requires a class the host cannot honestly attest.
# `fix-rich-save-boundary-and-layout` keeps its frozen planning set (committed as adf941b) and returns to
# ACTIVE_CHANGE when this carrier archives; its PRE is then re-booked at the revised tier-2 floor.
ACTIVE_CHANGE: harden-review-tier-2-eligibility
# ACTIVE_PHASE CONTROL is the cross-phase process-control value, used per the archived
# `harden-phase-gates` (2026-09-29) and `qualify-release-scope-evidence` (2026-10-08) precedents: this
# carrier changes the gate contract itself rather than any roadmap phase. It does NOT reopen Phase 14 or
# any other archived phase; NEXT_PHASE_ALLOWED stays false and no Phase 15 exists.
ACTIVE_PHASE: CONTROL
# PHASE_STATUS: VERIFICATION records that harden-review-tier-2-eligibility's implementation is frozen for
# verification: OpenSpec status reports 4/4 artifacts complete, `pnpm verify` is green apart from the
# registered UPSTREAM_PARSER_ORACLE_MISSING, and the machine audit passes. The fresh read-only POST review
# at the recorded tier-2 floor completed with a revised POST PASS (round 1 was FAIL on procedural
# bookkeeping MUST-FIX items, closed within the permitted boundaries — see
# evidence/post-review-run-2026-10-08.md) and `pnpm phase:post` returned GATE_STATUS: PASS against the
# booked report. The remaining steps are archive+sync (tasks 5.5/2.2) and returning ACTIVE_CHANGE to
# `fix-rich-save-boundary-and-layout` (task 3.3): its control-record section is restored verbatim from
# commit adf941b with REVIEW_MODEL Qwen3.8-Flash-Next-262k and a freshly recorded BASE_COMMIT. Per the
# standing rule, after each later status flip only the CURRENT_PHASE.md and tasks.md SHA-256 entries inside
# the existing gate reports are refreshed — never a conclusion, precondition, gateStatus or another
# report's fingerprint.
PHASE_STATUS: VERIFICATION
# BASE_COMMIT is HEAD immediately before this change's planning-set commit; every edit stays inside the
# union of the two scope sections below relative to it (checked over commits, index, worktree and untracked
# files by scripts/phase-quality-gate.mjs).
BASE_COMMIT: adf941bec1b18dfe8f5ab3593a96b8683c14d94d
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
# REVIEW_MODEL is the field this carrier changes. The recorded honest class becomes Qwen tier 2 because no
# reviewer on this host honestly self-attests DeepSeek tier 3; `PHASE_POLICY[*].review` (and CONTROL) is
# lowered to match it by this carrier's own implementation task. Higher classes stay eligible because the
# gate compares tiers with >=. See evidence/operator-review-tier-decision-2026-10-08.md.
REVIEW_MODEL: Qwen3.8-Flash-Next-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
# No next phase exists: the roadmap ended with the archived Phase 14. Any follow-on work requires its own
# operator handoff; this carrier authorizes nothing beyond its own gate-contract edit.
NEXT_PHASE_ALLOWED: false
# This change's own PRE and POST gates have passed (POST PASS booked, `pnpm phase:post` GATE_STATUS: PASS).
ARCHIVE_ALLOWED: true
MODEL_SWITCH_POLICY: single-model review policy at the honestly available class (Qwen tier 2) — see operator-review-tier-decision-2026-10-08.md, extending operator-self-review-decision-2026-09-29.md

# Scope for `harden-review-tier-2-eligibility` (ACTIVE_PHASE CONTROL), frozen at BASE_COMMIT adf941b.
# Process-control only: the gate script, its unit and BDD coverage, and the `phase-quality-gates` main spec
# synced at archive time. NO product source (packages/**, apps/**) is in scope, no dependency change, no
# persistence or network surface. Rollback reverts `PHASE_POLICY[*].review` to DEEPSEEK — a mechanical edit
# of the same file.
# The future archive directory is listed in advance per the Phase 10–13 precedent; if the archive tool stamps
# a different date, the listed path is aligned by operator-approved planned repair (precedent
# archive/2026-10-08-qualify-release-scope-evidence).
# `openspec/changes/fix-rich-save-boundary-and-layout/**` is listed ONLY as a read-only pass-through so the
# parked carrier's committed files do not read as scope drift while this carrier is active; this carrier
# makes no edit there (its content is frozen at adf941b).
# docs/COMPATIBILITY-MATRIX.md is intentionally NOT listed: this carrier produces no new upstream-execution
# evidence and relabels nothing.
# `restore-parser-oracle` remains a non-active planning handoff carrying UPSTREAM_PARSER_ORACLE_MISSING;
# this handoff authorizes nothing for it.
IMPLEMENTATION_SCOPE:
- scripts/phase-quality-gate.mjs
- tests/unit/phase-quality-gate.test.ts
- tests/bdd/features/phase-quality-gates.feature
- tests/bdd/steps/phase-quality-gates.steps.ts
- openspec/specs/phase-quality-gates/**

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- docs/VERIFICATION-LEDGER.md
- docs/PHASE-QUALITY-GATES.md
- docs/workflow-models.md
- AGENTS.md
- openspec/changes/harden-review-tier-2-eligibility/**
- openspec/changes/archive/2026-10-08-harden-review-tier-2-eligibility/**
- openspec/changes/fix-rich-save-boundary-and-layout/**
