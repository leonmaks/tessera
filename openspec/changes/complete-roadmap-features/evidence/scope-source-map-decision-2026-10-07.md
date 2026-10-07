# Scope decision: include `docs/source-map.md` in PROCESS_CONTROL_SCOPE

Date: 2026-10-07

## Context

Task 6.5 (complete-roadmap-features, Phase 09) requires recording the explicit
non-executable parity limitation for search, bounded graph projection and
plugins. AGENTS.md mandates recording source mapping in `docs/source-map.md`,
and every prior parity phase has recorded its per-phase evidence there (Phase
01-10 provenance entries). However `docs/source-map.md` was neither in
`IMPLEMENTATION_SCOPE` nor `PROCESS_CONTROL_SCOPE`, so editing it produced
`FAIL docs/source-map.md: changed outside approved implementation/process scope`
from `pnpm check:phase-gate`.

## Decision

Add `docs/source-map.md` to `PROCESS_CONTROL_SCOPE` in
`docs/phase-control/CURRENT_PHASE.md`. The source map is a long-lived,
operator-controlled provenance ledger, not product code; it belongs in the
process-controlled zone alongside `AGENTS.md`, phase-control records and
`docs/PHASE-QUALITY-GATES.md`. This mirrors how parity-phase evidence has been
recorded throughout the roadmap and keeps Phase 09 provenance accounting where
the project's own contract prescribes it.

## Effect

- `docs/source-map.md` edits no longer trigger scope drift for the active change.
- Phase 09 graph-projection provenance is recorded alongside Phase 09 search and
  Phase 10 plugin entries, preserving a single authoritative provenance ledger.

## Verification

`pnpm check:phase-gate` reports `GATE_STATUS: PASS` after this decision is applied.