# Operator archival decision — fix-global-spec-validation — 2026-10-07

## Decision

The repository operator approved closing the `fix-global-spec-validation` change as a historical
carrier (doc-only editorial change, no runtime behaviour) via an operator archival decision rather
than a machine phase gate, because it is not bound to the current phase (Phase 14 is the final,
archived phase; no Phase 15 is authorized and `ACTIVE_PHASE` stays `14`). The operator selected this
mechanism explicitly for closing the remaining active historical changes.

## What was done

- The change is a doc-only editorial repair of three main specifications (`outliner`,
  `properties-classes`, `tasks-journals`) to satisfy strict global validation: only the `Purpose` and
  normative-wording were edited; no requirement name, scenario or observable contract was changed.
- All tasks in `tasks.md` are `- [x]`: 1.1 (record the three strict-validator failures and confirm no
  BDD/TDD/property/parity scenario applies), 1.2 (apply only Purpose + wording edits, preserving every
  requirement/scenario), 2.1 (complete doc + regression qualification; parity needs no new fixture
  because the compatibility contract is unchanged), 2.2 (re-audit the Electron change's formerly
  blocked global validation gate without archiving either change unless each change's own exit criteria
  and archive guidance are met).
- The change declares `skip_specs: true` (no spec-level behaviour changes, zero deltas to sync on
  archive). `pnpm exec openspec validate --all --strict` reports 26 passed / 0 failed, including this
  change.
- Change moved to `openspec/changes/archive/2026-10-07-fix-global-spec-validation/`.

## Scope of this archive

- Applies to the `fix-global-spec-validation` change only.
- This is an operator archival decision because the change is a historical carrier outside the current
  phase control (Phase 14 archived; no next phase authorized). It is **not** a bypass of the phase gate
  for Phase 14 — that phase already passed `pnpm phase:pre` and `pnpm phase:post` (`GATE_STATUS: PASS`)
  and was archived normally. This decision only formalizes closing an older, fully-complete editorial
  carrier.
- No test was weakened or deleted; the compatibility contract is unchanged (no new parity fixture
  required, recorded in task 2.1).

## Follow-through

- The other active historical changes (`complete-roadmap-features`, `working-editor`,
  `electron-desktop-client`, `restore-upstream-parity-oracles`) are closed by separate operator archival
  decisions (some carrying explicit environment-gate caveats). `docs/phase-control/CURRENT_PHASE.md`
  remains `HANDOFF_REQUIRED` with Phase 14 as the final phase; Phase 15 is not authorized.