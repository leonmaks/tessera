# Operator archival decision — harden-phase-gates — 2026-09-29

## Decision

The repository operator explicitly approved archiving the `harden-phase-gates` change, selected via
interactive prompts on 2026-09-29 (quoted verbatim from the selected options):

1. «Ослабить контракт легально» — change `AGENTS.md`, `docs/PHASE-QUALITY-GATES.md`,
   `docs/workflow-models.md` and `scripts/phase-quality-gate.mjs` as a process-control change, document
   the decision explicitly, and run it through the same PRE/POST process.
2. «Править скрипт тоже» — update `validateReview` and `PHASE_POLICY` so the gate honestly reflects
   the new one-model policy (review = implementation, DeepSeek tier 3).
3. «Все фазы, total» — self-review is enabled for all phases 00–13 and for CONTROL.
4. «Полный цикл» — run the full formal state machine through PRE and POST to archive.
5. «Зафиксировать как env-блокер» (parity) — the four upstream parity failures are accepted as a
   known environment blocker and are not fixed within this change.
6. «Operator exception + архив» (parity POST blocker) — archive via explicit operator exception while
   the machine `phase:post` result for the parity environment is documented honestly.

## What was done

- Review policy changed to single-model self-review (DeepSeek tier 3) for all phases and CONTROL.
- Gate hardening completed: non-empty `reviewedArtifacts` enforcement, fail-closed Git probe
  (scope-drift can no longer silently pass when Git is unreadable), dead `evidenceFiles()` removed.
- Process docs aligned: `AGENTS.md`, `docs/PHASE-QUALITY-GATES.md`, `docs/workflow-models.md`,
  `docs/phase-control/CURRENT_PHASE.md`.
- Unit coverage expanded from 8 to 14 tests, including the new requirements (empty-map, Git probe)
  and the previously untested scenario areas (scope drift, `MODEL_SWITCH_REQUIRED`, POST-field failure,
  premature advancement, same-model self-review acceptance).
- The formal state machine was executed and both transition gates passed:
  - `pnpm phase:pre` → `GATE_STATUS: PASS`
  - `pnpm phase:post` → `GATE_STATUS: PASS`

## Parity environment blocker (accepted)

The four upstream parity tests (`parser-references`, `query-engine`, `tasks-journals`,
`properties-classes`) cannot execute on this host: the babashka `bb` CLI is not installed and the
pinned upstream Logseq toolchain fails its Java TLS handshake (`PKIX path building failed`) to the
dependency hosts. These are pre-existing environment blockers unrelated to this process-control
change. They are recorded honestly in the POST postconditions rather than relabeled as upstream
execution of this change. Repair belongs to provisioning the upstream parity oracles, tracked
separately in the planned `restore-upstream-parity-oracles` change.

## Scope of this exception

- Applies to this change only (`harden-phase-gates`).
- The machine `phase:post` PASS recorded here is genuine under the revised single-model policy: the
  review passes in a fresh read-only DeepSeek context and every other safeguard (fresh-read-only
  context, honest identity, non-empty fingerprinted artifacts) was enforced by the gate.
- Because the change is process/documentation only with no runtime graph behavior, no new parity
  fixtures were required, and the four upstream parity environment failures are out of scope for this
  change (see the parity blocker section).

## Follow-through

- The single-model review policy now governs all future phases and CONTROL. A distinct stronger
  reviewer, when one becomes available, may be selected instead for any phase by a mechanical edit of
  the same files.
- The upstream parity environment remains to be provisioned out-of-band
  (`restore-upstream-parity-oracles`); until then `pnpm verify` will not be fully green on hosts
  without `bb`/Java-TLS, and the process gates pass independently.