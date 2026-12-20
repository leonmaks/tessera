PERMIT_ONCE — diagnostic only, conditional on the existing contract probe and native preflight succeeding before browser launch.

Reviewer: GPT-6 (Codex; exact serving variant unavailable), fresh read-only delegated context. No files edited, tests executed, browser launched, or PRE/POST approval issued.

Session: /root/sort_isolation_diagnostic_review (interface selected gpt-6-astra; exact serving build not independently known). Root transcribed this reviewer response; this is not implementer self-approval.

Reviewed AGENTS.md, phase-quality and model policy, this change’s proposal/design/tasks/findings, all five isolation scripts, shared native sampler, V2 launcher/collector/checker differences, original benchmark, control record and V2 receipt.

The proposed run is consistent with the documented diagnostic scope:

- Exactly one browser-only CSS intervention: `.rich-block tr{isolation:auto!important}`. Production source and original test statements remain unchanged.
- Original 100×50 fixture, seed 20261113, 120 operations, 20 warmups, 100 measured samples, maximum 300ms assertion and 600000ms timeout remain intact. Launcher specifies one worker, zero retries and max-failures 1.
- Exclusive `isolation-v1` output prevents silently overwriting or repeating the run.
- Probe precedes native preflight; a valid native sample is required before browser execution.
- Native evaluation/close exceptions retain their original rejection. Capture failures remain recorded separately from benchmark failure.
- V2’s fail-safe ordering is retained: request sampler shutdown, confirm completion, then inspect the completed native stream. Cleanup failure produces nonzero launcher exit. Every status except `DIAGNOSTIC_PASS_NO_ACCEPTANCE` exits nonzero.
- Final trace-completion bytes and drop counts are checked against the saved file, addressing the documented late-export-counter uncertainty without extending export deadlines.
- Every completed metric checks the exact injected CSS, 5000 cells and computed row isolation `auto`.

Conditions and interpretation limits:

1. Execute only the reviewed launcher once. Stop after either outcome; preserve all failures and artifacts. A failed probe or native preflight prohibits browser launch.
2. V2 remains benchmark FAIL and observation FAIL. Late trace delivery does not retroactively satisfy its deadline.
3. New computed-style checks occur after each original completed measurement. They add observation work between operations; disclose that difference when comparing runs. A single profiled counterfactual can support localization, not prove stable performance or complete causal attribution.
4. Inspect recorded `Runtime.exceptionThrown` and `Inspector.targetCrashed` events explicitly during analysis: the completeness checker’s generic `incomplete|error` event-name matcher does not independently reject those names.
5. Native sampling brackets measurements but cannot exclude pressure between samples. No memory cleanup, resource stress or historical CEM01 attribution follows from this permission.
6. No production modification, acceptance, PRE/POST transition or archive is authorized. A production change to the existing row-isolation architecture decision requires concrete scope, behavioral regression coverage, fresh PRE and actual `phase:pre`.

SHA-256 fingerprints, relative to `openspec/changes/fix-table-sort-paint-budget/evidence/`:

```text
prepare-isolation-diagnostic.mjs C147A35889AF71670DF4B31CB502F63754DAE62CFD32D30066BD67C089EBD878
observe-isolation-v1.cjs        307D7EED98B328854B79FAC9430E6EB8EBC4ECE9BF8986FCBD414AE806DE7FFF
probe-isolation-v1.cjs          2D204C1BDC34BF13FA1DDE0375CB41D9F33B84B8BF95CA4DA2476AAC052A723C
check-isolation-v1.cjs          9C2C371CD51BF436AC778E5F916290A2D87BDA600604F99C488A3DE709E9ACD6
run-isolation-v1.ps1            7B1E17636D2BAD168FA6C87DF40B9F840A85D0C0809C4D81DE1CEB0D70E3A92B
sample-commit-v1.ps1            E607F814E4FB5533EDDC0CA70B4967B504912AF9AE6D39F0ECBC6FDA21FECD79
commit-native-v4.cs             F215A51EBDDE72F5D754FCEC9530844D4E27516ECF29AB01B44CA04E1021E093
profile-v2-findings.md          6EF557749F53EFD2E8180C88AF951A60077378882F3FA522B646358924FDB5CD
```

Original `tests/e2e/rich-block-table-views.spec.ts` SHA-256:

```text
75CBD65A5519CC1467A0651E7753678B83B5C9FE575F5AC535674EE6D4BC4CDF
```

CEM01 remains unresolved; CEM10’s historical failure remains preserved.
