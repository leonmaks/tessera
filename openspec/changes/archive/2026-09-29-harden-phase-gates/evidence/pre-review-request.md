# PRE-implementation review request — `harden-phase-gates`

You are the independent fresh read-only PRE reviewer for the active OpenSpec change
`harden-phase-gates` (phase `CONTROL`) in this repository.

## Rules

- Fresh context, read-only: do NOT edit, create, or delete any file.
- You are NOT the implementation model. Do not approve your own work; you are reviewing it.
- Verdict must be one of `PASS` or `FAIL` with explicit findings.
- Stop and report `FAIL` on any ambiguity, scope conflict, or policy violation.

## Read first

1. `AGENTS.md` — implementation prohibitions and architecture invariants.
2. `docs/IMPLEMENTATION-ROADMAP.md` — phase order and exit criteria.
3. `docs/PHASE-QUALITY-GATES.md` — five defenses and gate contract.
4. `docs/workflow-models.md` — model roles and workflow.
5. `docs/phase-control/CURRENT_PHASE.md` — active control record.
6. `upstream/baseline.json` — pinned baseline.

## Change under review

- `openspec/changes/harden-phase-gates/proposal.md`
- `openspec/changes/harden-phase-gates/design.md`
- `openspec/changes/harden-phase-gates/tasks.md`
- `openspec/changes/harden-phase-gates/specs/phase-quality-gates/spec.md`

Baseline state the change will modify:

- `scripts/phase-quality-gate.mjs`
- `tests/unit/phase-quality-gate.test.ts`
- `tests/bdd/features/phase-quality-gates.feature`
- `tests/bdd/steps/phase-quality-gates.steps.ts`

## Fingerprint manifest (SHA-256, repo root `75875d88648b3d1e10daf8da5eb4e34fdb90af2e`)

```text
a6bb9ca26a7a25dc8dc13f9e78ddfbc5c87128ecea55fa13acb1fda1b9aa2132  AGENTS.md
833b870615b896f5f295c2f033b36e5f182a3b611260acb9ee05951cc90de965  docs/IMPLEMENTATION-ROADMAP.md
734e0c85dcc2078ed0f5926f8e66057891ee84c6fbc415afd45b3f7d2ccaa999  docs/PHASE-QUALITY-GATES.md
e9474cc9e3fcf1c9cbce0ff4c4b2c2aa532f08997da67ea2bc705dea02446441  docs/workflow-models.md
34b67efe4fd4f2cd657f46334c211c7f9dba8c364aaa87c022d31157260bd93f  docs/phase-control/CURRENT_PHASE.md
42c2c20a41d29f0db461d89d38746aa9de20d37171e735925dc37c5c4465fe6c  openspec/changes/harden-phase-gates/proposal.md
340c3d41ce0a5826ec4bf3ae362793bc2e323219071a218f982c9370d6f81944  openspec/changes/harden-phase-gates/design.md
09b4a4bc99123c17b01813e92143019efe5130bbc72b6c0bdaae70b4e7a43197  openspec/changes/harden-phase-gates/tasks.md
a0419a3d76a1b99c7f885ad5bd63e704d46e3c8698fc6714b4a2ff4b9e9a12bc  openspec/changes/harden-phase-gates/specs/phase-quality-gates/spec.md
59630cd9ee34ed05ba897a41c887c8d3f40ab08e0e33e05cb3c8e3331f44a4d8  upstream/baseline.json
bdfd4d1a5cef6993f32a8e577abf5582e249a5e4974363ef715200a2fb3c5b4c  scripts/phase-quality-gate.mjs
fe8d77d0026cf437f4aa47923ce8729f187bdfc71aaeec51df75ef1db72e74ac  tests/unit/phase-quality-gate.test.ts
040e1de2f951724550aa0c9610f55448c96e62f50aaec38aec45b282810cf51a  tests/bdd/features/phase-quality-gates.feature
f8e3fbe9e19bfbf073222fad0ce7e0687994ac738e0e87947bfd8f499a991a27  tests/bdd/steps/phase-quality-gates.steps.ts
```

Verify at least the four change artifacts against this manifest before reviewing.

## Review checklist

Review history: two read-only review sessions on 2026-09-29 returned FAIL, both recorded
verbatim (`evidence/pre-review-fail-2026-09-29.md`,
`evidence/pre-review-fail-2026-09-29-session-2.md`). The planning finding (verify commands
with a bare `--` separator, forwarded literally by pnpm@10) was repaired in `tasks.md` and
independently confirmed closed by session 2. Both sessions self-identified as running on the
implementer's own model stack, so neither could issue PASS; a fresh review from a genuinely
different, stronger external model stack (tier 4) is required. Please verify the planning
package and issue an independent verdict.

1. Planning package coherence: proposal, design, tasks and spec delta describe the same change without gaps or contradictions.
2. Scope discipline: `IMPLEMENTATION_SCOPE` and `PROCESS_CONTROL_SCOPE` in the control record cover everything the tasks will touch and nothing more.
3. Model policy: `IMPLEMENTATION_MODEL` / `TEST_FIX_MODEL` / `REVIEW_MODEL` satisfy `PHASE_POLICY.CONTROL` (implementation DeepSeek tier 3, test/fix GLM tier 1, review tier 4).
4. BDD/TDD plan: every requirement in the spec delta maps to scenarios and to tasks with executable verification commands.
5. No architecture guardrail violation: the change is process-control only; no graph authority, dependency-direction or product-runtime impact.
6. Exit criteria are verifiable and match the deferred POST-review findings the proposal claims to close.

## Verdict format

Return:

```text
PRE VERDICT: PASS | FAIL
reviewerModel: <your exact model identity>
reviewSession: <opaque session identifier>
findings: <numbered list; empty only if PASS with no reservations>
preconditions confirmed: <selected change, phase, baseline, scope, model roles, BDD/TDD plan>
```

Do not produce the evidence JSON yourself; the implementer materializes it verbatim from
your verdict and the machine gate recomputes all fingerprints.
