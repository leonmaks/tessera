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
# This repository is locked for handoff. No product implementation is authorized
# until the active change records an eligible PRE PASS.
ACTIVE_CHANGE: rich-block-editor
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 23f0225489a1dd6ea13f15478d29bd55b39a5bde
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: single-model review policy (DeepSeek tier 3) — see operator-self-review-decision-2026-09-29.md

IMPLEMENTATION_SCOPE:
- packages/editor-ui/**
- packages/outliner/**
- packages/domain/**
- packages/graph-worker/**
- packages/import-export/**
- packages/parser/**
- apps/web/**
- tests/**
- package.json
- pnpm-lock.yaml
- playwright.config.ts

PROCESS_CONTROL_SCOPE:
- AGENTS.md
- docs/PHASE-QUALITY-GATES.md
- docs/workflow-models.md
- docs/phase-control/CURRENT_PHASE.md
- scripts/phase-quality-gate.mjs
- docs/adr/0011-electron-desktop-runtime.md
- openspec/changes/rich-block-editor/**
- .github/workflows/ci.yml
- .gigacode/settings.json
