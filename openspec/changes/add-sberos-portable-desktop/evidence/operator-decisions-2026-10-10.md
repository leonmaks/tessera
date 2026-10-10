# Operator decisions — 2026-10-10

Three decisions were asked on 2026-10-10 because each one changes who performs work or what may be claimed: two at the
handoff checkpoint that follows the fifth fresh read-only PRE pass, one later the same day when the booked freeze map
turned out to contradict the carrier's own scope. None was presumed by the implementing session. Selected options are
quoted verbatim.

## Decision 1 — the implementation stage stays with this session, and the class deviation is booked

The Phase 11 control record prescribes `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k`, and the executable matrix
prints `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k;
review=Qwen3.8-Flash-Next-262k` (measured: `node scripts/phase-quality-gate.mjs --audit`). The session that authored
the planning set honestly self-attests no higher than Qwen tier 2 and cannot attest its own backend from inside the
session, so the class for the first production edit was put to the operator rather than assumed.

> **Question** — «Матрица фазы 11 предписывает для production-стадии класс DeepSeek-V4-Flash-0731-262k, а эта сессия
> честно самоаттестуется не выше Qwen tier 2. Как вести производство (группа 4: deploy/Tessera.sh, параметризация
> scripts/package-desktop.mjs, docs/DEPLOY-SBEROS.md)?»
>
> **Selected** — «Всё здесь, зафиксировать понижение».

Consequences, stated plainly:

- The model fields in `docs/phase-control/CURRENT_PHASE.md` are **not** edited. They remain the operator's class
  assignment for the phase; the audit continues to print the recommendation, and `--audit` reports no drift because
  drift is computed against those fields, not against a claimed identity.
- The deviation this books is real: the production edits in tasks group 4 will be written by a session whose honest
  self-attestation sits one tier below the recommended class, under the same single-model policy precedent the
  repository already applies to review (`openspec/changes/archive/2026-09-29-harden-phase-gates/evidence/operator-self-review-decision-2026-09-29.md`,
  extended to the tier-2 review floor on 2026-10-08). A genuinely stronger implementation model remains eligible and
  would be preferred if one becomes available on this host.
- No gate check is weakened to accommodate it. The reviewer-tier comparison, the non-empty fingerprint map,
  `reviewerContext: "fresh-read-only"`, the fail-closed Git probe and the command suites stay exactly as they are.
- The POST review is unaffected by this decision: it is still a separate fresh read-only pass, booked separately.

## Decision 2 — the target-host probe runs now

> **Question** — «Когда снимать доказательства с целевого ноутбука? Опросник deploy/probe-sberos-linux.sh
> (read-only, пишет только свой отчёт) решает ветку песочницы A/B/C и включает исполняющую группу 6.»
>
> **Selected** — «Запущу probe сейчас и пришлю отчёт».

Until that report is booked in `evidence/`, no document may conclude which sandbox branch SberOS falls on, and
`docs/DEPLOY-SBEROS.md` keeps the executed and not-executed sections separate (tasks 6.5). Implementation of tasks
groups 2–5 does not depend on the branch and continues in a branch-independent form.

## Decision 3 — how to repair the self-contradictory PRE freeze map (asked later the same day)

After tasks 4.2/4.6/4.7 had been executed, a machine re-measurement of the fourteen fingerprinted entries of the booked
PRE report printed four `STALE` lines: `scripts/package-desktop.mjs`, `docs/DESKTOP.md` and `docs/DEPLOY-PORTABLE.md` —
each one a file this carrier's own scope sections oblige it to edit — plus `docs/phase-control/CURRENT_PHASE.md`, which
the standing re-measure rule already covers. Because `--post` re-validates the PRE report
(`scripts/phase-quality-gate.mjs:229`) and `docs/PHASE-QUALITY-GATES.md:94` admits no exception, the POST gate was
ungreenable for every possible implementation. The implementing session did not pick a repair itself: two of the three
available ones (reverting required work; overwriting fingerprints inside the report that grants permission) would have
broken a rule in `AGENTS.md`, so the choice was put to the operator.

> **Question** — «Как чинить самопротиворечивую замороженную карту PRE-отчёта?» (варианты: ремонт в объёме носителя +
> свежий PRE; изменение стоячего правила и самого гейта; оставить блокировку забуканной)
>
> **Selected** — «Ремонт в объёме + свежий PRE (рекомендую)».

Consequences: design D6 records the exclusion rule, tasks group 8 books the steps, `PHASE_STATUS` goes back to
`PLANNING` for exactly one fresh read-only re-booking of the corrected map and then forward again. No gate check is
weakened, no fingerprint is hand-copied, no completed task is reverted, and the attempt 1–5 history stays on the record.
The third option — editing `scripts/phase-quality-gate.mjs` and `docs/PHASE-QUALITY-GATES.md` to exempt scope files from
the re-check — was rejected by the operator; had it been chosen, the blast radius would have included the control plane
of every future phase, and the gate script is itself inside the current freeze so it would have required the same
re-booking anyway.

## Environment observations recorded at decision time

**Point-in-time snapshot.** Everything below describes the tree at the moment the two decisions above were taken, and it
is retained verbatim rather than rewritten. It is no longer the current state: tasks groups 2–5 have since landed
(`deploy/Tessera.sh`, the `--platform`/`--arch` parameterization of `scripts/package-desktop.mjs`, the launcher contracts
under `tests/**`, `docs/DEPLOY-SBEROS.md`), which is disclosed in `evidence/implementation-run-2026-10-10.md` and in the
annotation preceding `PHASE_STATUS` in the control record. Current state, evidence and measurements live there.

Planning-only at that moment: the carrier had touched no production file. The working tree at this checkpoint contains the
planning set, `deploy/probe-sberos-linux.sh` (read-only instrument), the `.gitattributes` rule that keeps `*.sh`
checked out with LF, the booking pair in `evidence/`, and the control record. Nothing in `apps/**`, `packages/**` or
`scripts/**` differed from `BASE_COMMIT`.
