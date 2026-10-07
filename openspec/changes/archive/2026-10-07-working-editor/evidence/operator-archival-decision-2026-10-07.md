# Operator archival decision — working-editor — 2026-10-07

## Decision

The repository operator approved archiving the `working-editor` change (the local-hosted rich editor;
Phase 07 editor surface) as a historical carrier via an operator archival decision, because it is not
bound to the current phase (Phase 14 is the final, archived phase; no Phase 15 is authorized and
`ACTIVE_PHASE` stays `14`). The change had one open delivery task (3.1) which was completed and evidenced
before archiving (see below).

## What was done

- Task 3.1 completed and marked `[x]`, with evidence recorded in `tasks.md` on 2026-10-07:
  - `openspec validate working-editor --strict` — **Valid**.
  - `pnpm build:web` — **PASS** (dist/assets built; only the standard chunk-size warning).
  - `pnpm typecheck` — **PASS**.
  - `pnpm test:parity` — **35 passed / 1 failed**, the single failure being the known environment
    blocker `UPSTREAM_PARSER_ORACLE_MISSING`, not a regression.
  - `pnpm test` — **277 passed / 1 failed**, same parser-oracle env blocker; all unit/property/contract
    suites green.
  - `pnpm verify` component gates — boundaries **OK**, specs **OK** (21), typecheck **OK**; the only
    failing step is `pnpm check:phase-gate` (`FAIL active OpenSpec change does not exist`), which holds
    only because the final Phase 14 active change is archived — the documented terminal end-of-roadmap
    state, orthogonal to this change.
- The change's `specs/editor-ui/spec.md` ADDED requirements (local text/structure persistence, usable
  page/tree controls incl. `TESSERA-LOCAL-COLLAPSE`, and failed-save visibility/recovery) are absorbed
  into the main `editor-ui` spec on archive (specsUpdated).
- Change moved to `openspec/changes/archive/2026-10-07-working-editor/`.

## Scope of this archive

- Applies to the `working-editor` change only.
- This is an operator archival decision instead of a machine phase gate because the change is a
  historical carrier outside the current phase control. It is **not** a bypass of the Phase 14 gate —
  that phase already passed `pnpm phase:pre`/`pnpm phase:post` (`GATE_STATUS: PASS`) and was archived
  normally.
- The intentionally preserved product deviation `TESSERA-LOCAL-COLLAPSE` (collapse is local renderer
  state, never a graph transaction) is retained as recorded. No test was weakened or deleted.

## Follow-through

- The remaining active historical changes (`electron-desktop-client`, `restore-upstream-parity-oracles`)
  are closed by separate operator archival decisions (some carrying explicit environment-gate caveats).
  `docs/phase-control/CURRENT_PHASE.md` remains `HANDOFF_REQUIRED` with Phase 14 as the final phase;
  Phase 15 is not authorized.