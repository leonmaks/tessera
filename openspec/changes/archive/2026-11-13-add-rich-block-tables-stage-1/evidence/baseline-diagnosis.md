# Baseline command/environment diagnosis

Before production edits the planned `pnpm test -- <files>` unexpectedly ran the full suite: this pnpm forwards `--` to Vitest. The accidental broad run was interrupted after launcher failures and journal property failures. No failing assertion, fixture or seed was changed.

Resolution for focused commands: use `pnpm test <files>` (and corresponding BDD/E2E/desktop script arguments without the extra separator). A direct node Vitest invocation is equivalent. A verified focused pnpm report contains exactly rich-tables.test.ts (3 passed). tasks/design commands were corrected before PRE.

Isolated tests:
- baseline-rich-codec.json:19 passed,0 failed.
- baseline-journal-properties.json:2 passed,0 failed at the unchanged seeds and assertions, maxWorkers1. The accidental broad run's property failures were not reproduced in isolation. Full verify remains required; this does not waive any future failure.
- baseline-launchers.json:3 passed,3 failed; hardcoded C: Git shell absent and sh not on PATH.
- Adding the real D:/Program Files/Git/usr/bin shell to the child PATH still failed inside the sandbox: MSYS NtCreateDirectoryObject denied with0xC0000022. baseline-launchers-with-git-shell.json retains this failure.
- The same existing tests ran with automatic approval outside the sandbox and real Git shell on PATH: baseline-launchers-unsandboxed.json records actual result. No test/launcher source changed. Full verify will require the same host environment and permission; no fake shell or skipped tests.

VITEST_MAX_WORKERS is supported by the installed Vitest runtime. Setting it to1 controls host concurrency, without changing seeds, counts, assertion values or time budgets. Full-suite verification and resulting statuses will be recorded independently.
