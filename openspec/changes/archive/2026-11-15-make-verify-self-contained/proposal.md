# Proposal

## Why
Ordinary pnpm verify currently needs a manual Git shell PATH correction and a one-worker environment setting on this host. The operator requests a self-contained command without weakening tests or timeouts.

## What Changes
- Bootstrap only the verification child environment with a stable one-worker policy and executable-validated POSIX shell discovery, including Git installed on any drive.
- Keep all five existing verification stages, complete test selection, exit propagation and fail-fast ordering.
- Add BDD and regression coverage before implementation, then run ordinary pnpm verify without external settings.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
None: skip_specs:true for verification tooling under existing repository-harness/phase gates. No product/public compatibility contract, graph authority, protocol or persistence changes.

## Impact
package.json verify entry, scripts/verify.mjs, tests/unit/verify-runner.test.ts and @verify-runner BDD. No lockfile/dependency or architecture change. Pinned Logseq be800f171172c259d4dd942346e4d247a0783738 remains; full parity required. No data migration, Git commit, unrelated source repair or next roadmap phase. Previous archives immutable. Rollback restores captured package entry and removes only owned new files.
