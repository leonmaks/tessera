# Domain prerequisite — separate handoff required, 2026-10-14

Operator approved three independently closable prerequisites. Original umbrella PRE FAIL and raw runtime RED are immutable. Runtime admission sources are byte-preserved under its deferred-admission with source hashes, not GREEN and not removed from required feature acceptance. Structural admission uses actual existing undo/redo persistence-failure and conflict behavior. Baseline ff007f57ceb98d8781077014dafb220474541412 and upstream pin are frozen. Composition is now closed and read-only. Fresh domain handoff repair PASS admits domain planning and executable test preparation only. Domain namespace repair has fresh PRE, independent POST, lifecycle fingerprint refresh and actual machine POST PASS. Source/test evidence and all closed composition files remain preserved. Runtime/UI remain disabled. No prerequisite starts automatically after archive.

ACTIVE_CHANGE: archive/2026-10-14-add-project-journal-domain
ACTIVE_PHASE: 04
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

PROCESS_CONTROL_SCOPE:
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
