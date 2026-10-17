# Verification environment repair

The first full verify reached its tests and failed5 of631 (followup-verify.log). Three portable-launcher assertions could not resolve a POSIX shell. Two existing project/journal property tests exceeded their unchanged5000ms timeout under default file concurrency. No CSS, graph or arrow assertion failed in this run.

Read-only diagnosis: portable-launchers.test.ts probes C:/Program Files/Git/usr/bin/sh.exe and then sh on PATH. This host has Git at D:/Program Files/Git and its usr/bin was absent from the inherited PATH. Installed Vitest's resolver explicitly supports process.env.VITEST_MAX_WORKERS. No dependency/config/source/test files were edited to repair this environment.

Subsequent invocations prepend D:/Program Files/Git/usr/bin to this command's process PATH and set VITEST_MAX_WORKERS=2. No global setting, test timeout, expected value, random seed, fixture or baseline was changed. Independent reviewer agreed this is an environment-only repair and requested final full verify.

The recheck command used pnpm test -- followed by three file paths; this CLI form actually ran the entire144-file suite on this host. Its result is631 PASS, not a claim of a three-file-only invocation (followup-environment-recheck.log). A fresh full pnpm verify using the same process environment is recorded separately in followup-verify-final.log. Original failures remain unedited evidence.
