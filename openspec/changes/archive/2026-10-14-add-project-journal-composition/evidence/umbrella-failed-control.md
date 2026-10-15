# Project journals — structural handoff, 2026-10-14

Only the first bounded checkpoint is open for planning. The predecessor control and archive are frozen in the active change evidence. Production remains forbidden until fresh PRE and the actual machine PRE PASS. Later domain/runtime/UI checkpoints remain disabled until separately reviewed handoff.

ACTIVE_CHANGE: add-project-tree-and-shared-journal
ACTIVE_PHASE: 02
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
- packages/outliner/src/index.ts
- tests/unit/project-journal-atomicity.test.ts
- tests/property/project-journal-composition-invariants.test.ts
- tests/bdd/features/project-journals.feature
- tests/bdd/steps/project-journals.steps.ts

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- openspec/changes/add-project-tree-and-shared-journal/**
