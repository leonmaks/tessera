# Phase07 explicit24-hour time inputs
ACTIVE_CHANGE: use-24-hour-time-inputs
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: openspec/changes/use-24-hour-time-inputs/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: openspec/changes/use-24-hour-time-inputs/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
- apps/web/src/time-input-24.tsx
- apps/web/src/basic-block-metadata.tsx
- apps/web/src/event-card.tsx
- tests/unit/time-input-24.test.tsx
- tests/property/time-input-24.test.ts
- tests/e2e/time-input-24.spec.ts
- tests/bdd/features/time-input-24.feature
- tests/bdd/steps/time-input-24.steps.ts

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/use-24-hour-time-inputs/**
