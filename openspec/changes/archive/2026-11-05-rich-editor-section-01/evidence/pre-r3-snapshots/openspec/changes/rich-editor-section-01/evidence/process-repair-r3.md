# Process repair requiring fresh PRE R3

R2 independently approved feature01+04 scope, then the machine PRE passed before production work. Current implementation is authorized by that historical R2 review; this repair does not retroactively change its verdict.

The first full `pnpm verify` stopped at scope audit because Vitest5's initial JSON reporter produced untracked `.vitest/json/output.json`. That file was created by this change's failed BDD harness after the frozen inherited baseline, not by another feature. It has been moved, intact, to `evidence/obsolete-default-vitest-report.json`; there is no blanket `.vitest/**` allowlist. The corrected harness explicitly writes all subsequent per-case JSON reports to this change's evidence directory. Inherited fingerprints remain immutable.

Actual pnpm12 invocation showed that `pnpm test -- paths` forwards literal `--` to Vitest and starts the full corpus. `tasks.md` and `tdd.md` now use `pnpm test paths`, likewise for BDD/Playwright scripts. Direct Node equivalents were used for focused RED/GREEN and are recorded in raw evidence. Behavioral scope, assertions, tolerances, seeds and baselines are unchanged.

Calendar rollover: the exact own archive target is now `openspec/changes/archive/2026-11-05-rich-editor-section-01/**`. No foreign archive wildcard is admitted. Control is returned to PLANNING for fresh read-only PRE of these process changes. Production edits pause until a new machine PRE PASS. Full parity already passed23 files43 tests; full verify has not passed and no POST/archive is claimed.
