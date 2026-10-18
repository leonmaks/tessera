# Phase07 first-party meeting time selection
ACTIVE_CHANGE: replace-antd-meeting-time-picker
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: openspec/changes/replace-antd-meeting-time-picker/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: openspec/changes/replace-antd-meeting-time-picker/evidence/post-implementation-gate.json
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

- apps/web/src/lazy-meeting-time.tsx
- apps/web/src/meeting-time-loader.ts
- apps/web/src/meeting-time-picker.tsx
- apps/web/src/style.css
- package.json
- pnpm-lock.yaml
- THIRD_PARTY_NOTICES.md
- tests/unit/meeting-time-loader.test.ts
- tests/unit/lazy-meeting-time.test.tsx
- tests/e2e/antd-meeting-time.spec.ts
- tests/e2e/journal-block-types.spec.ts
- tests/bdd/features/antd-meeting-time.feature
- tests/bdd/steps/antd-meeting-time.steps.ts
- apps/web/src/meeting-time-values.ts
- tests/unit/meeting-time-values.test.ts
- tests/property/meeting-time-values.test.ts
- tests/e2e/meeting-time-picker.spec.ts
- tests/bdd/features/meeting-time-picker.feature
- tests/bdd/steps/meeting-time-picker.steps.ts
PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/use-24-hour-time-inputs/**

- openspec/changes/add-lazy-antd-meeting-time-picker/**
- openspec/changes/replace-antd-meeting-time-picker/**
