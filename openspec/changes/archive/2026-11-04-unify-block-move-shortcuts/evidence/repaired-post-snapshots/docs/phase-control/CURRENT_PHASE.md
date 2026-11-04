# Phase07 unified Alt-arrow movement
ACTIVE_CHANGE: unify-block-move-shortcuts
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 7f9417daae5af705e33eb17386fe169251679c41
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: openspec/changes/unify-block-move-shortcuts/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: openspec/changes/unify-block-move-shortcuts/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
- apps/web/src/block-actions.ts
- apps/web/src/main.tsx
- tests/unit/block-actions.test.ts
- tests/e2e/block-actions-menu.spec.ts
- tests/e2e/block-structure-keys.spec.ts
- tests/e2e/editor-menu.spec.ts
- tests/unit/block-reorder-actions.test.ts
- tests/unit/block-move-shortcuts.test.ts
- tests/property/block-move-shortcuts.test.ts
- tests/e2e/block-move-shortcuts.spec.ts
- tests/bdd/features/block-move-shortcuts.feature
- tests/bdd/steps/block-move-shortcuts.steps.ts
- tests/unit/block-navigation.test.ts
- tests/property/block-navigation.test.ts
- tests/e2e/block-navigation.spec.ts
- tests/bdd/features/block-navigation.feature
- tests/bdd/steps/block-navigation.steps.ts
PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/unify-block-move-shortcuts/**
- openspec/changes/add-block-reorder-actions/**
# Existing dirty prerequisites are frozen read-only by inherited-readonly-manifest.json.
- openspec/changes/add-block-actions-menu/**
- apps/web/src/basic-block-view.tsx
- apps/web/src/block-actions-menu.tsx
- apps/web/src/style.css
- tests/property/block-actions.test.ts
- tests/unit/block-actions-menu.test.tsx
- tests/property/block-reorder-actions.test.ts
- tests/e2e/block-reorder-actions.spec.ts
- tests/e2e/event-card.spec.ts
- tests/bdd/features/block-actions-menu.feature
- tests/bdd/steps/block-actions-menu.steps.ts
- tests/bdd/features/block-reorder-actions.feature
- tests/bdd/steps/block-reorder-actions.steps.ts
