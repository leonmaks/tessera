# Tessera Phase Control

# Bootstrap change `phase-quality-gates` was archived on 2026-09-29 by explicit
# operator exception; see its evidence/operator-archival-decision-2026-09-29.md.
# The machine phase:post result for that bootstrap change remains FAIL by design
# (missing PRE report, reviewer below tier 4) and is retained as honest evidence.
# CI keeps using audit mode only.
#
# This repository is locked for handoff. No product implementation is authorized
# until the active change records an eligible independent PRE PASS.
ACTIVE_CHANGE: harden-phase-gates
ACTIVE_PHASE: CONTROL
PHASE_STATUS: HANDOFF_REQUIRED
BASE_COMMIT: NOT_SET
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: GLM-5.3-Flash-262k
REVIEW_MODEL: STRONGER_EXTERNAL_REVIEW_REQUIRED
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: escalate migrations, distributed protocols, security, public compatibility, upstream conflicts and release decisions

IMPLEMENTATION_SCOPE:
- scripts/phase-quality-gate.mjs
- tests/unit/phase-quality-gate.test.ts
- tests/bdd/features/phase-quality-gates.feature
- tests/bdd/steps/phase-quality-gates.steps.ts

PROCESS_CONTROL_SCOPE:
- AGENTS.md
- docs/PHASE-QUALITY-GATES.md
- docs/workflow-models.md
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/harden-phase-gates/**
- package.json
- .github/workflows/ci.yml
