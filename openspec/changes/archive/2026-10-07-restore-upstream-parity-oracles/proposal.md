# Proposal

## Why

The pinned upstream checkout (`.reference/logseq` at `be800f171172c259d4dd942346e4d247a0783738`) is now provisioned on this machine, and the three DB-side parity tests can reach the pinned oracle route. However, the two independently-authored oracle scripts that complete the reference side of the differential tests lived only inside the previous machine's checkout and were not preserved in the repository: `deps/db/script/tessera_phase04_oracle.cljs` and `deps/graph-parser/script/tessera_parser_oracle.cljs`. Without them, `tests/parity/properties-classes.test.ts`, `tests/parity/tasks-journals.test.ts` and `tests/parity/parser-references.test.ts` fail with explicit `UPSTREAM_*_ORACLE_MISSING` errors, so the Phase 03/04 differential evidence cannot be reproduced.

## What Changes

- Re-author the phase04 DB observables oracle under a clean-room constraint: it SHALL execute equivalent operations against the pinned `deps/db` environment and print a single JSON snapshot as the last stdout line.
- Re-author the parser reference oracle for `deps/graph-parser`: it SHALL accept one base64-encoded `{content, format}` argument and print the pinned parser AST as JSON in the last stdout line.
- Keep durable canonical copies of both scripts in the repository (`tests/fixtures/parity/oracles/`) so a future checkout provisioning can restore them mechanically instead of losing them again; the parity tests keep invoking the in-checkout paths unchanged.
- Document the provisioning step that copies canonical oracle scripts into the pinned checkout.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `compatibility-oracle`: define the two reference-provider oracle scripts as part of the executable upstream-evidence surface, including their observable output contracts and the fail-loud behavior when they are absent.

## Impact

Affects the pinned checkout scratch files (untracked), new canonical fixtures under `tests/fixtures/parity/oracles/`, documentation of the provisioning step, and no product runtime code. The existing parity tests, normalizers and candidate providers remain untouched: the oracle output contract is already fully determined by those tests, so re-authoring restores the previously specified reference side rather than redefining evidence. No persistence migration; rollback deletes the new fixture copies and checkout files.
