# Operator decisions at the PRE checkpoint — 2026-10-10

Two decisions were asked at the handoff checkpoint that follows the fifth fresh read-only PRE pass, because both
change who performs work or what may be claimed. Neither was presumed by the implementing session. Selected options
are quoted verbatim.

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

## Environment observations recorded at decision time

Planning-only so far: the carrier has touched no production file. The working tree at this checkpoint contains the
planning set, `deploy/probe-sberos-linux.sh` (read-only instrument), the `.gitattributes` rule that keeps `*.sh`
checked out with LF, the booking pair in `evidence/`, and the control record. Nothing in `apps/**`, `packages/**` or
`scripts/**` differs from `BASE_COMMIT`.
