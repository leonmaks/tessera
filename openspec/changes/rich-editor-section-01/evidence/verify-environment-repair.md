# Full verification environment repair

`verify-r2.log`: all boundaries/specs/scope/type checks passed, then 743/748 tests passed. The five failures are in unchanged inherited tests: three portable Linux launcher tests could not resolve POSIX sh, and two property files exceeded their existing 5000ms deadline under the full parallel load. No section test failed.

The actual Git installation is `D:/Program Files/Git`; its existing `usr/bin/sh.exe` reports GNU bash5.2.37. Add that directory to this test process PATH; do not install or change a system shell. `environment-focused-r1.log`: all three affected files/eight tests PASS with `--maxWorkers=1` and the original seed/assertions/5000ms timeouts.

To run the exact required `pnpm verify` command without changing package scripts or Vitest configuration, restrict only its parent PowerShell process affinity temporarily to CPU mask3. The child Node runtime then honestly reports `os.availableParallelism()=2`, so Vitest's unchanged default chooses one worker. Restore the parent affinity in `finally`. This bounds scheduling contention; no test is filtered, skipped, reseeded or granted extra time. Git longpaths/fsmonitor flags and disabled pnpm auto-version download apply only to this process and do not change tracked configuration.

The failing logs remain evidence. Full verification is not marked PASS until the actual complete rerun exits0; fresh POST must inspect this repair and unchanged inherited fingerprints.
