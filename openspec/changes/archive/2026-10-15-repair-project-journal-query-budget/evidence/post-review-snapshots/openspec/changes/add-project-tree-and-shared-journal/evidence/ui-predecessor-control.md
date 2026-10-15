# Runtime implementation admitted by fresh PRE and machine PRE, 2026-10-14

Operator-approved prerequisite split. Composition/domain are CLOSED with independent POST, actual machine POST, exact sync/archive and strict/audit PASS. Original failures and immutable report history remain. Fresh boundary handoff admitted planning/test preparation; initial runtime PRE FAIL R01â€“R04 is retained. Fresh /root/runtime_pre_repair PRE PASS and actual pnpm phase:pre PASS now admit only the frozen runtime scope. UI remains disabled. Phase01 portable-adapter extraction and domain-index additive export are explicit bounded repairs, with closed semantics/test fixtures preserved. Frozen baseline and strongest honestly available model metadata remain unchanged; no baseline move or commit conceals accumulated work.

ACTIVE_CHANGE: archive/2026-10-15-add-project-journal-runtime
ACTIVE_PHASE: 06
PHASE_STATUS: CLOSED
BASE_COMMIT: ff007f57ceb98d8781077014dafb220474541412
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: true

IMPLEMENTATION_SCOPE:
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

PROCESS_CONTROL_SCOPE:
- docs/ARCHITECTURE.md
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- openspec/changes/add-project-journal-composition/**
- openspec/changes/add-project-journal-domain/**
- openspec/changes/add-project-journal-runtime/**
- openspec/changes/add-project-tree-and-shared-journal/**
- openspec/specs/outliner-composition/spec.md
- openspec/changes/archive/2026-10-14-add-project-journal-composition/**
- openspec/specs/project-journal-domain/spec.md

- openspec/changes/archive/2026-10-14-add-project-journal-domain/**
- openspec/specs/project-journal-runtime/spec.md

- openspec/changes/archive/2026-10-15-add-project-journal-runtime/**
