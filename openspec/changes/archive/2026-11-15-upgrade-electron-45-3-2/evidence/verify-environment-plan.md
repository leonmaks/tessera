# Required-command failure and bounded environment correction

First full verify exit1:214 files passed/8failed,1004tests passed/13failed. Complete raw verify.log retained. No production or test-source edit is proposed.

Confirmed environment defect: portable-launchers expects a usable sh. Git executable is D:/Program Files/Git/cmd/git.exe; real POSIX shell D:/Program Files/Git/usr/bin/sh.exe reports GNU bash5.2.37. Test searches C:/Program Files/Git/usr/bin/sh.exe then sh on PATH. Append the existing D:usr/bin directory to the child command PATH.

Remaining timeout/cascade cause is unproven resource contention: availableParallelism16; native query parity49test dedicated run passed, full verify query timed out. Property tests timed out under unchanged5000ms limits; first browser timeout caused subsequent Target closed errors. Use installed documented VITEST_MAX_WORKERS=1 to test the contention hypothesis without changing source, seeds, run counts, isolation, timeouts or expectations. This is not a performance-budget increase or default-concurrency PASS claim.

One focused diagnostic command (direct Node+shim Vitest) selects exactly:
- tests/parity/query-engine.test.ts
- tests/property/project-journal-composition-invariants.test.ts
- tests/property/workspace-journal-invariants.test.ts
- tests/unit/automatic-save-conflict.test.ts
- tests/unit/portable-launchers.test.ts
- tests/unit/rich-table-keyboard.test.ts
- tests/unit/rich-table-selection.test.ts
- tests/unit/table-view-coordinate-options.test.ts

Execute after fresh PRE and actual hard PRE with only temporary appended PATH and VITEST_MAX_WORKERS=1, restore both variables afterwards. Preserve focused log/exit. If it passes, execute complete pnpm verify once under exactly that declared environment, retaining original default-concurrency failed evidence. Failure stops progression; no uncontrolled repeat, process killing, cache cleanup or test/source repair authorized.
