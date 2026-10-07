# Operator archival decision — electron-desktop-client — 2026-10-07

## Decision

The repository operator approved archiving the `electron-desktop-client` change (native Windows desktop
shell over the shared auth host and worker; Phase 11 desktop/CLI surface) as a historical carrier via an
operator archival decision, because it is not bound to the current phase (Phase 14 is the final, archived
phase; no Phase 15 is authorized and `ACTIVE_PHASE` stays `14`). The delivery task 5.2 (exit audit) was
completed and evidenced before archiving (see below).

## What was done

- Task 5.2 (exit audit) completed and marked `[x]`, with evidence recorded in `tasks.md` on 2026-10-07:
  - `openspec status --change electron-desktop-client` — 4/4 artifacts complete; change validates strict.
  - `pnpm exec openspec validate --all --strict` — **23 passed / 0 failed**, including this change.
  - The three strict-validation spec failures that previously kept the global gate red (`outliner`,
    `properties-classes`, `tasks-journals`) were fixed by the now-archived `fix-global-spec-validation`
    change and no longer block.
  - Scoped exit criteria evidenced per `verification.md` and tasks 4.1–4.3: persistence/one-writer
    recovery, renderer isolation, close/export, offline packaging, and cross-shell web-vs-desktop
    comparison (recorded separately from true upstream differential evidence, preserving
    `TESSERA-LOCAL-COLLAPSE`).
- The change's `specs/desktop-cli-runtime/spec.md` ADDED requirements (offline launch, data lifecycle,
  renderer isolation, failure/close control, native Markdown export) are absorbed into the main
  `desktop-cli-runtime` spec on archive (specsUpdated).
- Change moved to `openspec/changes/archive/2026-10-07-electron-desktop-client/`.

## Unresolved environment gates (preserved, not relabelled)

1. **`tests/desktop/cross-shell.spec.ts` chromium blocker** — launches a system Playwright Chromium that
   is not installed; download blocked by the corporate MITM proxy (503 redirect to
   `scs-response.sberbank.ru`). Same blocker class as `UPSTREAM_PARSER_ORACLE_MISSING`.
2. **Pinned-parser parity env blocker** (`UPSTREAM_PARSER_ORACLE_MISSING`) — the unrelated parser-side
   parity gate remains open.

These are preserved as honest open gates, not relabelled as compatibility, per the operator's archival
strategy. Archiving this change does not claim they are closed, and does not claim full Phase 11 or
upstream-execution qualification (the ledger records per-phase test-double/source-inspection with
`compatible: false`).

## Scope of this archive

- Applies to the `electron-desktop-client` change only.
- This is an operator archival decision rather than a machine phase gate because the change is a
  historical carrier outside the current phase control. It is **not** a bypass of the Phase 14 gate —
  that phase already passed `pnpm phase:pre`/`pnpm phase:post` (`GATE_STATUS: PASS`) and was archived
  normally.
- No test was weakened or deleted; the unresolved env gates are recorded, not removed.

## Follow-through

- The remaining active historical change (`restore-upstream-parity-oracles`) is closed by a separate
  operator archival decision with an explicit environment-gate caveat.
  `docs/phase-control/CURRENT_PHASE.md` remains `HANDOFF_REQUIRED` with Phase 14 as the final phase;
  Phase 15 is not authorized.