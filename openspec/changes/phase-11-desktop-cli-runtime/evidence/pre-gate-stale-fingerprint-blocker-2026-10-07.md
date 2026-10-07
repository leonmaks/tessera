# PRE-gate blocker record — stale tasks.md fingerprint (2026-10-07)

Honest record of a `pnpm phase:pre` FAIL. This note is not an attempt to force a
gate green; it documents why the PRE-gate evidence is stale and what the correct
forward path is.

## Command and result

```text
pnpm phase:pre
GATE_STATUS: FAIL
FAIL openspec/changes/phase-11-desktop-cli-runtime/evidence/pre-implementation-gate.json:
    stale fingerprint for openspec/changes/phase-11-desktop-cli-runtime/tasks.md
```

## Root cause

`evidence/pre-implementation-gate.json` certifies the **pre-implementation planning
state** (Phase 11 tasks 1.1–6.1 all `[ ]` at PRE materialization). During the Phase 11
implementation in this session all six tasks were closed to `[x]` (commits `b159e7a`,
`5d74392`, `1737575`, `dd16d1c`). As a result the recorded SHA-256 fingerprint for
`tasks.md` (`d86c54bed…`) no longer matches the current file, and the phase:pre gate
correctly reports the mismatch rather than fabricating a PASS.

The other four reviewed artifacts (proposal.md, design.md, spec.md, CURRENT_PHASE.md)
were unchanged during implementation and their fingerprints still match; only
`tasks.md` is stale because implementation is complete.

## Why this is not repaired by re-running phase:pre

Re-running `phase:pre` would certify a PRE gate over **post-implementation** state,
which is the wrong gate. Implementation is finished and fully qualified (see
`docs/VERIFICATION-LEDGER.md` Phase 11 section: BDD 7/7, unit+property 10/10,
boundaries/specs/phase-gate PASS, openspec validate --strict valid, parity
`compatible:false` retained). `docs/phase-control/CURRENT_PHASE.md` still records
`PHASE_STATUS: PLANNING` and `POST_IMPLEMENTATION_GATE: REQUIRED`.

## Correct forward path

The appropriate hard gate after a qualified implementation is the **POST gate**
(`phase:post`), which requires a fresh read-only POST review and sets
`ARCHIVE_ALLOWED: true`. The stale-fingerprint FAIL here is expected evidence that
the PRE snapshot is frozen at planning time; it is preserved, not erased.

## Blocker status

- Blocker kind: process/evidence state transition (PRE gate no longer applicable to the now-complete implementation).
- The PRE gate PASS recorded in `pre-implementation-gate.json` was valid for the planning state at materialization time and remains valid as that snapshot.
- Not attempted: editing fingerprints or the gate json to force a green, or re-running phase:pre to retroactively certify post-implementation state.