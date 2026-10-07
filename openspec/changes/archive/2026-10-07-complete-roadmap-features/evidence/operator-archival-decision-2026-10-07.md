# Operator archival decision — complete-roadmap-features — 2026-10-07

## Decision

The repository operator approved archiving the `complete-roadmap-features` change (the carrier for
Phase 09 release-gate work and for the carried-forward phases 08–13) as a historical change via an
operator archival decision, overturning the earlier task 9.3 decision that kept it ACTIVE.

**Overturned decision (task 9.3):** task 9.3 recorded that the change would remain ACTIVE
(`ARCHIVE_ALLOWED: false`, `NEXT_PHASE_ALLOWED: false`) until the two environment blockers were
resolved, so that the roadmap exit criteria could be completed once the blockers were cleared.

**New operator decision:** archive now. The two environment blockers are genuinely unresolvable on this
host (corporate MITM proxy): they are **preserved as honest, unresolved gates**, not relabelled as
compatibility, and they do not prevent archiving the change carrier. Archiving the carrier does not
claim upstream-execution qualification for the affected phases; that qualification remains documented
per-phase as test-double/source-inspection with `compatible: false` in the verification ledger.

## What was done

- All tasks in `tasks.md` are `- [x]` (sections 1–9). `pnpm exec openspec validate complete-roadmap-features --strict`
  reports Valid; `openspec status` shows 3/3 planning artifacts complete (specs skipped via `skip_specs: true`).
- The Phase 09 release-gate run and close-out evidence are recorded in `docs/VERIFICATION-LEDGER.md`
  ("Phase 09 release-gate run — 2026-10-07" and "…close-out — 2026-10-07").
- Change moved to `openspec/changes/archive/2026-10-07-complete-roadmap-features/`.

## Unresolved environment gates (preserved, not relabelled)

1. **Phase 03 `UPSTREAM_PARSER_ORACLE_MISSING`** — `tests/parity/parser-references.test.ts` cannot run a
   pinned upstream parser oracle on this host: native `bb`/Maven does not honour a user truststore, so
   missing transitive Maven descriptors reach `repo1.maven.org` and fail PKIX under the corporate MITM
   root. The authored parser-oracle route stays designed (`restore-upstream-parity-oracles` change) and
   unrelabelled.
2. **`tests/desktop/cross-shell.spec.ts` chromium dependency** — launches a system Playwright Chromium
   that is not installed; its download is blocked by the corporate MITM proxy (503 redirect to
   `scs-response.sberbank.ru` from `cdn.playwright.dev`). Same blocker class as the parser oracle.

These gates remain open after archiving and are recorded in `docs/source-map.md` and
`docs/VERIFICATION-LEDGER.md`. No test was weakened or deleted to reach this status.

## Scope of this archive

- Applies to the `complete-roadmap-features` change only (Phase 09 carrier plus carried-forward phases
  08–13).
- This is an operator archival decision, not a machine phase gate, because the change is a historical
  carrier outside the current phase control (Phase 14 is the final, archived phase; no Phase 15 is
  authorized and `ACTIVE_PHASE` stays `14`). It does **not** bypass the Phase 14 gate — that phase passed
  both `pnpm phase:pre` and `pnpm phase:post` (`GATE_STATUS: PASS`) and was archived normally.

## Follow-through

- The remaining active historical changes (`working-editor`, `electron-desktop-client`,
  `restore-upstream-parity-oracles`) are closed by separate operator archival decisions.
- `docs/phase-control/CURRENT_PHASE.md` remains `HANDOFF_REQUIRED` with Phase 14 as the final phase;
  Phase 15 is not authorized. If the two environment blockers are later resolved, a fresh
  `phase:pre`/`phase:post` review would be required before updating the phase-09 upstream-qualification
  record.