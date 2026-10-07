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
# Control is now locked for handoff to Phase 11 (Desktop/CLI runtime). The next
# phase SHALL NOT start automatically: it requires a separate handoff checkpoint
# that opens the Phase 11 OpenSpec change and records a valid PRE PASS.
ACTIVE_CHANGE: phase-10-plugin-compatibility
ACTIVE_PHASE: 10
PHASE_STATUS: HANDOFF_REQUIRED
BASE_COMMIT: 0669757bb11f94b44a5fe3609e0f1924e4076f63
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
# next-phase-allowed remains false: it is only set true by the separate handoff
# checkpoint produced by the next phase's phase:pre gate (a valid PRE PASS for
# the Phase 11 change). It is documented as a decision here, not yet granted.
NEXT_PHASE_ALLOWED: false
# archive flag resets after the Phase 10 change was archived on 2026-10-07; it is
# set true again only by the next active phase's POST gate.
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: single-model review policy (DeepSeek tier 3) — see operator-self-review-decision-2026-09-29.md

IMPLEMENTATION_SCOPE:
- packages/plugin-sdk/**
- packages/plugin-host/**
- packages/graph-client/**
- packages/graph-worker/**
- apps/web/**
- apps/desktop/**
- tests/**
- package.json
- pnpm-lock.yaml
- vitest.config.ts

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
- openspec/specs/plugins/**
- openspec/specs/complete-roadmap-features/**
- openspec/changes/phase-10-plugin-compatibility/**
- openspec/changes/archive/2026-10-07-phase-10-plugin-compatibility/**
- openspec/changes/complete-roadmap-features/**
- .github/workflows/ci.yml
- .gigacode/settings.json
