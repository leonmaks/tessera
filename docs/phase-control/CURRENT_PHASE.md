# Phase07 basic block control panel with read-only phase01/06 metadata repair
ACTIVE_CHANGE: add-block-control-panel
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 03dc413384475f716e0a30f8b55c11e8945fa128
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: openspec/changes/add-block-control-panel/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: openspec/changes/add-block-control-panel/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
- packages/graph-db/src/contracts.ts
- packages/graph-db/src/sqlite-graph-core.ts
- packages/domain/src/editor-protocol.ts
- packages/graph-worker/src/portable-editor-runtime.ts
- apps/web/src/basic-block-view.tsx
- apps/web/src/block-timestamps.ts
- apps/web/src/main.tsx
- apps/web/src/style.css
- tests/unit/basic-block-view.test.tsx
- tests/unit/block-control-panel.test.tsx
- tests/unit/editor-runtime.test.ts
- tests/e2e/editor-menu.spec.ts
- tests/e2e/basic-journal-blocks.spec.ts
- tests/bdd/features/editor-menu-surface.feature
- tests/bdd/steps/editor-menu-surface.steps.ts
- tests/bdd/features/block-control-panel.feature
- tests/bdd/steps/block-control-panel.steps.ts

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/refine-editor-menu-surface/**
- openspec/changes/add-block-control-panel/**
