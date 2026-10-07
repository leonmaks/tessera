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
# requirement (specsUpdated: 1 added). Phase 13 is the FINAL roadmap phase; with
# its archive the 13-phase implementation roadmap is complete. The repository is
# locked and no further roadmap phase can start automatically.
ACTIVE_CHANGE: phase-13-remote-api
ACTIVE_PHASE: 13
PHASE_STATUS: HANDOFF_REQUIRED
BASE_COMMIT: 29b7f5f
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
# next-phase-allowed remains false permanently: Phase 13 is the final roadmap
# phase and there is no Phase 14. A future handoff would require a new roadmap
# decision, not a PRE gate on a next phase.
NEXT_PHASE_ALLOWED: false
# archive flag resets after the Phase 13 change was archived on 2026-10-07; with
# the roadmap complete it is not set true again by any further phase's POST gate.
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: single-model review policy (DeepSeek tier 3) — see operator-self-review-decision-2026-09-29.md

IMPLEMENTATION_SCOPE:
- packages/sync-protocol/**
- packages/sync-client/**
- packages/sync-runtime/**
- packages/remote-api/**
- packages/graph-worker/**
- packages/graph-client/**
- packages/graph-db/**
- tests/**
- package.json
- pnpm-lock.yaml
- vitest.config.ts
- playwright.electron.config.ts

PROCESS_CONTROL_SCOPE:
- AGENTS.md
- docs/PHASE-QUALITY-GATES.md
- docs/workflow-models.md
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- docs/IMPLEMENTATION-ROADMAP.md
- scripts/phase-quality-gate.mjs
- docs/adr/0011-electron-desktop-runtime.md
- openspec/specs/sync/**
- openspec/specs/rtc-sync/**
- openspec/specs/remote-semantic-api/**
- openspec/specs/desktop-cli-runtime/**
- openspec/specs/complete-roadmap-features/**
- openspec/changes/archive/2026-10-07-phase-13-remote-api/**
- openspec/changes/archive/2026-10-07-phase-12-rtc-sync/**
- openspec/changes/complete-roadmap-features/**
- openspec/changes/archive/2026-10-07-phase-11-desktop-cli-runtime/**
- openspec/changes/archive/2026-10-07-phase-10-plugin-compatibility/**
- .github/workflows/ci.yml
- .gigacode/settings.json
