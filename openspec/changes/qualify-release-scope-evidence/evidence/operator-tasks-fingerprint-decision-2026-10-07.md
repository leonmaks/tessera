# Operator decision 6 — tasks.md bookkeeping against the booked PRE fingerprints (2026-10-07)

Recorded as a separate artifact on purpose: `evidence/operator-scope-decisions-2026-10-07.md` is one of the
eleven paths fingerprinted by the booked PRE report, and precondition 2 of that report forbids editing any of
them after booking except the `docs/phase-control/CURRENT_PHASE.md` SHA-256 entry. Appending this decision to
that file would have broken its own fingerprint, so it is recorded here instead.

## Question put to the operator (verbatim intent)

`evidence/pre-implementation-gate.json` fingerprints `openspec/changes/qualify-release-scope-evidence/tasks.md`,
and `scripts/phase-quality-gate.mjs:157-163` recomputes every listed fingerprint live — including in `--post`
mode, which re-validates the PRE report (`phase-quality-gate.mjs:224`). Ticking a task box while working through
sections 2–5 therefore produces a `stale fingerprint for ...tasks.md` finding and blocks `pnpm phase:post`,
while precondition 2 authorizes refreshing only the control-record entry.

Options offered: authorize a checkbox-only refresh of that single entry; never touch `tasks.md` and keep
progress only in evidence files; or apply every tick in one step at task 5.4.

## Chosen: «Checkbox-only refresh allowed»

The operator authorizes refreshing **only** the `tasks.md` SHA-256 entry inside
`evidence/pre-implementation-gate.json`, and **only** when the diff to `tasks.md` is checkbox state
(`- [ ]` → `- [x]`). Any other edit to `tasks.md` remains a planning repair that requires a fresh PRE review.

Boundaries of this authorization, stated so it cannot be stretched:

- no review conclusion, `gateStatus`, precondition or `supersedes` text may be edited;
- no fingerprint other than `tasks.md` (plus the already-documented
  `docs/phase-control/CURRENT_PHASE.md` status-transition refresh) may change;
- each refresh must be accompanied by a checkbox-only diff; if a refresh is ever needed for a file whose diff is
  not checkbox-only, work stops and a fresh PRE review is obtained instead;
- `REVIEW_MODEL` stays `DeepSeek-V4-Flash-0731-262k`.

## Supporting precedent

`openspec/changes/archive/2026-10-07-phase-14-rich-block-editor-core/evidence/pre-implementation-gate.json`
fingerprints that change's `tasks.md` and `proposal.md` at hashes that still match the archived files, whose nine
task boxes are all `- [x]` — i.e. in the accepted precedent the tick state and the booked fingerprint were kept
consistent rather than allowed to drift into a gate failure.

## Refresh log (each refresh verified checkbox-only first)

| When | `tasks.md` hash in `evidence/pre-implementation-gate.json` | Checkbox-only evidence |
|---|---|---|
| booked by the PRE review (planning state) | `32f551e1f535e317ed897cc3bd16336720fa6d38357d7eba3c8399a9ab2ce2bc` (`git show 5ace048:...tasks.md`) | 19 unchecked boxes at booking |
| refreshed with the harness commit `72b7b92` (tasks 2.4, 3.1–3.3) | `cd26a14632c0fb9f0702c7df4f30a26c582a31760dc1bb74d829620f38fe06b7` | that commit's `tasks.md` differs from `5ace048`'s only in `- [ ]` → `- [x]` on those four task lines (12 unchecked boxes remain) |
| after tasks 4.1, 4.2, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3 | `9048d2dce82a4001ca3471c1f3f9b234125d4df1e733983d6fd005910b4f5b76` | `git diff -U0` showed exactly 8 changed lines, each `- [ ] N.N` → `- [x] N.N`, with the task text byte-identical |
| after task 5.4 (`PHASE_STATUS: VERIFICATION`, audit PASS) | `41b336259521d68de457ea779cc37256ec0889cc44bcb81b68958395d75eca65` | single line `- [ ] 5.4 …` → `- [x] 5.4 …` |

Alongside these, `docs/phase-control/CURRENT_PHASE.md` moved `IMPLEMENTATION` → `VERIFICATION` and its entry was
refreshed to `71332f412d092ef191edeb2bf2405b23a913638a4e8df1333aea2fbcb9097b72`, which is the status-transition
refresh precondition 2 of the PRE report already allows. No `gateStatus`, conclusion, precondition,
`supersedes` text or any other fingerprint in that report was touched.
