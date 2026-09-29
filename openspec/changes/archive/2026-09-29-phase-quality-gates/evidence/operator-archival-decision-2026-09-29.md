# Operator archival decision — 2026-09-29

## Decision

The repository operator explicitly approved the following, selected via interactive GigaCode prompts on 2026-09-29 (quoted verbatim from the selected options):

1. «Исключение оператора → архив (Recommended)» — "Вы явно одобряете исключение: для этого одного бутстрэп-чейнджа принятое внутреннее fresh-read-only ревью (verdict PASS) + машинный аудит PASS признаются достаточными. Я фиксирую решение verbatim в OpenSpec-артефактах чейнджа (не переписывая отчёт), переключаю контрольную запись и архивирую через openspec archive."
2. «Да, запланировать (Recommended)» — follow-up change for the deferred MAJOR+MINOR findings was approved; planned as `openspec/changes/harden-phase-gates/`.

## Scope of this exception

- Applies to THIS bootstrap change only (`phase-quality-gates`).
- Task 4.2 is closed by this decision: the change is archived despite the machine `phase:post` FAIL.
- The recorded internal fresh-read-only review verdict (PASS on change content, `evidence/post-implementation-gate.json`) plus the machine audit `GATE_STATUS: PASS` are accepted as sufficient completion evidence for this one change.

## What this decision does NOT do

- It does NOT relabel the reviewer as a stronger/tier-4 external reviewer. `REVIEW_MODEL: STRONGER_EXTERNAL_REVIEW_REQUIRED` remains binding for all future phases.
- It does NOT create or fabricate a pre-implementation report; the missing PRE evidence for this bootstrap change is accepted as a by-design structural gap of introducing the gate system from inside itself.
- It does NOT weaken or modify `scripts/phase-quality-gate.mjs`, the review-tier policy or any future-phase gate. The machine `phase:post` result for this change remains FAIL by design and is retained as honest evidence.
- It does NOT authorize implementation of any product phase. The repository stays handoff-locked until the next active change records an eligible independent PRE PASS.

## Follow-through

- Deferred review findings (3 MAJOR, 6 MINOR) are captured in the planning artifacts of `harden-phase-gates`; its implementation requires an eligible PRE review first.

## Environment observations recorded at archival time (2026-09-29)

Before archiving, the full `pnpm verify` chain was executed. All process gates passed (boundaries, specs, audit `GATE_STATUS: PASS`, typecheck, OpenSpec validate 26/26, unit `phase-quality-gate.test.ts` 7/7, focused BDD `@phase-quality-gates` 2/2). The complete Vitest suite reported 7 pre-existing, environment-dependent failures unrelated to this process change. The full BDD run afterwards reported 62/67 scenarios passing; all 5 failures carry the identical worker-eval Node-version signature described below (electron-desktop scenarios only).

- 4 parity tests fail because the pinned upstream Logseq checkout is absent on this machine: `.reference/logseq` exists but is empty, so `git rev-parse HEAD` resolves up into this repository and reports `UPSTREAM_CHECKOUT_MISMATCH` (expected `be800f171172c259d4dd942346e4d247a0783738`) plus one `UPSTREAM_PARSER_ORACLE_MISSING`. Repair requires provisioning the pinned checkout out-of-band.
- 3 `desktop-host` unit tests and 5 `electron-desktop` BDD scenarios fail with `SyntaxError: Unexpected token 'import'` at the top-level `await import('node:os')` of the tsx bootstrap worker created with `eval: true`; local Node v22.17.0 is below the project floor `engines >=22.20.0`, whose parser accepts this module syntax in worker eval. Repair requires upgrading Node.

The operator explicitly acknowledged these failures and approved archiving anyway; they are recorded here as honest evidence rather than repaired within this change. Their repair belongs to environment provisioning and is out of scope for both this change and `harden-phase-gates`.
