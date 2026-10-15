# UI07 bounded repair planning after independent POST FAIL — 2026-10-15

Final frozen POST1cd021e3 identified F1 typed scoped owner resolution and F2 Meeting-only participant controls. Historical r2 full green commands remain historical; final acceptance must rerun after repair. Closed composition/domain/runtime/query sources and original60/71 remain immutable. Only3 UI production files are repair candidates (project-provider.ts, main.tsx, event-card.tsx), after meaningful regression RED, new fresh PRE and actual machine PRE. All other r2 production hashes are frozen. No archive/next phase until fresh POST and actual gate. See ui-post-findings-repair-contract.md.

ACTIVE_CHANGE: add-project-tree-and-shared-journal
ACTIVE_PHASE: 07
PHASE_STATUS: PLANNING
BASE_COMMIT: ff007f57ceb98d8781077014dafb220474541412
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
- tests/unit/project-journal-query-budget.test.ts
- tests/bdd/features/project-journal-query-budget.feature
- tests/bdd/steps/project-journal-query-budget.steps.ts
- packages/outliner/src/index.ts
- tests/unit/project-journal-composition.test.ts
- tests/property/project-journal-composition-invariants.test.ts
- tests/bdd/features/project-journal-composition.feature
- tests/bdd/steps/project-journal-composition.steps.ts
- tests/parity/project-journal-composition.test.ts
- tests/fixtures/parity/project-journal-composition/native_oracle.cljs
- tests/fixtures/parity/project-journal-composition/fixture.json
- packages/domain/src/project-journals.ts
- packages/domain/src/index.ts
- tests/unit/project-journal-domain.test.ts
- tests/property/project-journal-invariants.test.ts
- tests/bdd/features/project-journal-domain.feature
- tests/bdd/steps/project-journal-domain.steps.ts
- tests/parity/project-journal-identity.test.ts
- tests/fixtures/parity/project-journal-identity/native_oracle.cljs
- tests/fixtures/parity/project-journal-identity/fixture.json
- packages/domain/src/workspace-protocol.ts
- packages/graph-db/src/index.ts
- packages/graph-db/src/sqlite-graph-core.ts
- packages/graph-db/src/browser-graph.ts
- packages/graph-db/package.json
- packages/graph-worker/src/editor-runtime.ts
- packages/graph-worker/src/portable-editor-runtime.ts
- packages/graph-worker/src/browser-editor-runtime.ts
- packages/graph-worker/src/project-journal-runtime.ts
- packages/graph-worker/src/workspace-queries.ts
- packages/graph-worker/src/workspace-order.ts
- packages/graph-worker/src/editor-node.ts
- packages/graph-worker/src/index.ts
- packages/graph-worker/package.json
- packages/graph-client/src/editor-client.ts
- packages/graph-client/src/workspace-context.ts
- packages/graph-client/src/index.ts
- packages/desktop-cli-runtime/src/editor-host.ts
- scripts/editor-host.ts
- apps/desktop/src/main.ts
- apps/web/src/browser-sqlite.worker.ts
- apps/web/src/session.ts
- apps/web/src/capture-intents.ts
- tests/unit/workspace-identity-runtime.test.ts
- tests/unit/project-journal-runtime.test.ts
- tests/unit/project-journal-atomicity.test.ts
- tests/unit/project-journal-query.test.ts
- tests/unit/workspace-protocol.test.ts
- tests/unit/workspace-client-context.test.ts
- tests/unit/capture-intent-codec.test.ts
- tests/unit/browser-graph-adapter.test.ts
- tests/property/workspace-journal-invariants.test.ts
- tests/property/capture-intent-invariants.test.ts
- tests/parity/project-journal-runtime.test.ts
- tests/bdd/features/project-journal-runtime.feature
- tests/bdd/features/project-journals.feature
- tests/bdd/steps/project-journal-runtime.steps.ts
- tests/bdd/steps/project-journals.steps.ts
- tests/support/project-journal-runtime.ts
- tests/e2e/project-journal-worker.spec.ts
- tests/unit/editor-runtime.test.ts
- tests/unit/journal-runtime.test.ts
- tests/unit/editor-worker.test.ts
- tests/unit/desktop-host.test.ts
- tests/bdd/steps/working-editor.steps.ts
- tests/bdd/steps/electron-desktop.steps.ts
- tests/desktop/client.spec.ts
- tests/e2e/browser-worker.spec.ts
- packages/domain/src/routes.ts
- apps/web/src/main.tsx
- apps/web/src/style.css
- apps/web/src/workspace-sections.ts
- apps/web/src/workspace-view-state.ts
- apps/web/src/project-provider.ts
- apps/web/src/project-tree.tsx
- apps/web/src/project-journal.tsx
- apps/web/src/event-card.tsx
- apps/web/src/universal-field.tsx
- apps/web/src/project-capture.ts
- apps/web/src/project-journal-view-state.ts
- tests/unit/project-journal-provider.test.ts
- tests/unit/project-journal-view-state.test.ts
- tests/unit/event-fields.test.tsx
- tests/unit/app-routes.test.ts
- tests/unit/desktop-policy-close-bounds-zoom.test.ts
- tests/e2e/project-journals.spec.ts
- tests/e2e/project-capture.spec.ts
- tests/e2e/event-card.spec.ts
- tests/e2e/project-routes.spec.ts
- tests/e2e/workspace-sections.spec.ts
- tests/desktop/project-journals.spec.ts
- tests/support/project-journal-ui.ts
- tests/property/project-capture-invariants.test.ts

PROCESS_CONTROL_SCOPE:
- docs/ARCHITECTURE.md
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- openspec/changes/add-project-tree-and-shared-journal/**
- openspec/changes/archive/2026-10-14-add-project-journal-composition/**
- openspec/changes/archive/2026-10-14-add-project-journal-domain/**
- openspec/changes/archive/2026-10-15-add-project-journal-runtime/**
- openspec/specs/outliner-composition/spec.md
- openspec/specs/project-journal-domain/spec.md
- openspec/specs/project-journal-runtime/spec.md
- openspec/specs/project-journals/spec.md

# Independently closed bounded query repair; UI return PRE passed.
- openspec/changes/archive/2026-10-15-repair-project-journal-query-budget/**
