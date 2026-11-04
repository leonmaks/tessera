# Acceptance environment repair

The initial full `pnpm verify` is retained as verify.log: 701 passed / 5 failed. Three Linux launcher contracts could not resolve POSIX sh. `Get-Command git` resolved D:/Program Files/Git/cmd/git.exe; C:/Program Files/Git/usr/bin/sh.exe does not exist. D:/Program Files/Git/usr/bin/sh.exe --version executed successfully. Adding its directory to PATH supplies the existing test's documented shell alternative without editing launchers or their tests.

The other two failures were unchanged fast-check tests exceeding the existing 5000ms test timeout during the default parallel run. Vitest's installed resolver explicitly supports VITEST_MAX_WORKERS. Setting it to 1 changes scheduling only. No timeout, tolerance, seed, number of cases, expected value or baseline changed.

environment-recheck.log executes all eight cases in the three affected files with corrected PATH and one worker: 8 passed. verify-serial.log then executes the actual complete pnpm verify with those environment settings: 176 files / 706 tests passed, boundaries/specs/phase audit/typecheck passed. parity.log separately executes all 42 parity cases successfully. These are new measured results, not relabelled initial failures.

New logs and screenshots belong to this dated completion evidence. Earlier reports/logs and archive manifests remain unchanged. No production source, application lifecycle or user graph/profile was modified. Fresh POST must still review final source hashes and all required browser/BDD/desktop acceptance before archive.
