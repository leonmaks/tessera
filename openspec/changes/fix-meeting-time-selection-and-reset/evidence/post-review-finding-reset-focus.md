# Early POST finding — reset loses keyboard focus

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). Review session: `2026-10-18-/root/time_corrections_post`.

This review context inspected the active change, its PRE-effective source/test diff, regression evidence, architecture boundaries and historical fingerprints. It did not edit production, tests, planning, control or historical evidence. No POST approval or gate JSON is issued from this context.

## Finding

Priority P2, active design Decision3: an acknowledged reset must close the form and focus its summary. In the initially reviewed `apps/web/src/basic-block-metadata.tsx`, `resetTime` called `trigger.current?.focus()` inside its success branch while `busy` still disabled that summary. Only the subsequent `finally` branch cleared `busy`. A keyboard-activated reset therefore removed the focused reset cross without restoring focus to the summary.

The existing pointer scenario masked the defect: the cross prevented the default mouse-down focus change, and the preceding Close had already focused the summary. A keyboard regression must focus the cross, activate it with Enter and require the resulting summary to be focused after ACK.

The implementer confirmed this with genuine failing execution in `reset-focus-red.log`: the semantic reset succeeded and the summary read `Указать время`, but `toBeFocused()` received `inactive`. The failure was reported before this context issued any POST verdict.

## Required disposition

Restore summary focus after the successful reset's render has committed `open=false` and `busy=false`; preserve failure/retry behavior and the existing semantic operation. Keep the keyboard assertion as a permanent regression fixture. The implementer's subsequent repair is documented in `reset-focus-repair.md`; this context does not approve that repaired version. Final verification and a distinct fresh read-only POST review must assess it.

## Other inspection results before the repair

The initial implementation changed exactly the four production files admitted by the active design. Current product expectation repairs matched the explicit operator decision and retained invalid-submit, optional clear, stale retry and identity checks. Four inherited BDD writers changed only their uniquely named active evidence destinations. The reset used the existing typed `block.metadata.set` command and one worker-owned prepared composition; no new graph authority, schema, dependency or public protocol was introduced.

Independently recomputed all175 active PRE fingerprints and448 historical OpenSpec artifact fingerprints: zero stale or missing entries. Configured Git inventory matched inherited dirty work plus approved active files; initial Windows fsmonitor/long-path diagnostics did not represent historical deletion. Original RED logs showed five unit/property failures and four browser failures for the operator defects. The initial final browser run recorded25/25 PASS, but did not cover this keyboard focus gap. Those observations are historical evidence, not approval of final repaired source.

Archive and next-phase authorization remain disabled. The parent implementer owns the remaining verification and handoff to a new reviewer.
