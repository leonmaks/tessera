# Phase07 journal block types
ACTIVE_CHANGE: add-journal-block-types
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: f82faac677eae32ff052349db8f6c5adbdaec195
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: openspec/changes/add-journal-block-types/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: openspec/changes/add-journal-block-types/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
- packages/domain/src/journal-block-metadata.ts
- packages/domain/src/editor-protocol.ts
- packages/domain/src/index.ts
- packages/graph-worker/src/portable-editor-runtime.ts
- apps/web/src/basic-block-metadata.tsx
- apps/web/src/basic-block-view.tsx
- apps/web/src/main.tsx
- apps/web/src/style.css
- tests/unit/journal-block-metadata.test.ts
- tests/property/journal-block-metadata.test.ts
- tests/parity/journal-block-metadata.test.ts
- tests/e2e/journal-block-types.spec.ts
- tests/bdd/features/journal-block-types.feature
- tests/bdd/steps/journal-block-types.steps.ts
- tests/e2e/basic-journal-blocks.spec.ts
- tests/bdd/features/descendant-marker-alignment.feature
- tests/bdd/steps/descendant-marker-alignment.steps.ts

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/add-journal-block-types/**
- openspec/changes/align-descendant-marker-with-guide/**
