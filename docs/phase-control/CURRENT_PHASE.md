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
ACTIVE_CHANGE: qualify-release-scope-evidence
ACTIVE_PHASE: CONTROL
# Back to PLANNING on 2026-10-07 for two scope repairs, both operator-approved and both recorded in the
# change's design (D6, D7) rather than absorbed in-flight, as AGENTS.md requires:
#   1. apply discovered that tests/desktop/cross-shell.spec.ts drives a retired editor surface (Enter-splits,
#      always-editable textarea); once the engine fix let it run it failed on that stale UI model, so task 2.4
#      retargets the driver onto the shipped surface without dropping any compared intent;
#   2. the PRE review of that repair found the frozen main spec openspec/specs/editor-ui/spec.md still
#      requiring Enter to split a block while every green suite asserts a line inside the block, so this change
#      also carries an editor-ui spec delta registering TESSERA-RICH-BLOCK-KEYBOARD as a named deviation —
#      hence openspec/specs/editor-ui/** joins PROCESS_CONTROL_SCOPE below;
#   3. the eligible PRE review (a frontier-class fresh read-only reviewer, which the machine gate accepts at
#      tier 4 >= REVIEW_MODEL tier 3) then required two more declarations, both operator-approved: docs/DESKTOP.md
#      still tells users "Enter splits blocks", so that shipped document joins the scope and gets corrected;
#      and the future archived directory of this change is listed below in advance, following the Phase 10–13
#      precedent (git show 875b025:docs/phase-control/CURRENT_PHASE.md lines 129-133), so that archiving does
#      not register as an unplanned scope drift.
# The record moves to IMPLEMENTATION below because the regenerated PRE report for this repaired scope
# (evidence/pre-implementation-gate.json, reviewSession
# gigacode-fresh-read-only-pre-review-2026-10-07-qualify-release-scope-evidence-booking-pass) recorded
# GATE_STATUS: PASS from a fresh read-only reviewer at the required tier; the refresh of this file's SHA-256
# entry in that report is a fingerprint update only, with no conclusion or precondition edited.
# Moved to VERIFICATION on 2026-10-07 once every task this carrier can execute before review was done and
# evidenced: sections 1-3 green (desktop 10 passed / 0 failed, BDD 106 scenarios and 385 steps passed, e2e
# 13 passed / 1 skipped unchanged) and the section 4 documentation tasks delivered. Section 5 was then measured
# rather than quoted: `pnpm test:parity` 35 passed / 1 failed with that single failure still
# `UPSTREAM_PARSER_ORACLE_MISSING` and no test double flipped to compatible; `pnpm verify` showing boundaries,
# specs, phase-gate audit and typecheck OK with 277 unit tests passed and the same recorded parser-oracle
# failure as its only red; `pnpm exec openspec validate --all --strict` 23 passed / 0 failed. Task 4.3 and
# tasks 5.5-5.6 are the remaining gate and archive steps and stay open until the POST review and the archive
# complete. Only the SHA-256 entries of this file and of the change's `tasks.md` were refreshed in
# `evidence/pre-implementation-gate.json` — the latter under the operator's explicit checkbox-only
# authorization (`evidence/operator-tasks-fingerprint-decision-2026-10-07.md`) — and no review conclusion,
# precondition or `gateStatus` was edited.
PHASE_STATUS: VERIFICATION
BASE_COMMIT: c56fa661fcba44b92d22c64f9f51bae651ce9a40
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
# The roadmap was extended by operator decision on 2026-10-07 to add Phase 14
# (rich block editor core J01 contract delta). Phase 14 is now the active carrier;
# this flag stays false (a subsequent Phase 15 would itself require a new roadmap
# decision and its own eligible PRE PASS, not an automatic start), and the phase
# gate opens Phase 14 once a fresh PRE review records PASS.
NEXT_PHASE_ALLOWED: false
# archive flag resets after the Phase 13 change was archived on 2026-10-07; it becomes
# eligible for Phase 14 only after its own PRE/POST gates pass.
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: single-model review policy (DeepSeek tier 3) — see operator-self-review-decision-2026-09-29.md

# Scope for `qualify-release-scope-evidence` (ACTIVE_PHASE CONTROL), frozen at BASE_COMMIT c56fa66.
# Deliberately narrow: this carrier repairs one desktop acceptance harness gate and the evidence
# documentation. Product runtime packages are NOT in scope and must not be edited by this change.
IMPLEMENTATION_SCOPE:
- tests/desktop/**
- .env.example

PROCESS_CONTROL_SCOPE:
- docs/COMPATIBILITY-MATRIX.md
- docs/DESKTOP.md
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- openspec/changes/archive/2026-10-07-qualify-release-scope-evidence/**
- openspec/specs/compatibility-oracle/**
- openspec/specs/editor-ui/**
- openspec/specs/repository-harness/**
- openspec/changes/qualify-release-scope-evidence/**
