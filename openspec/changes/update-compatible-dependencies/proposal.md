## Why

The operator requests current compatible dependencies and, above all, working rebuilt application artifacts. Registry checks on 2026-10-12 show stale direct dependencies, an unfinished pnpm 12 esbuild build-policy entry, and a packaging script pinned separately to Electron 44.4.0.

## What Changes

- Update all external workspace dependencies to current stable releases that retain the declared Node >=22.20 runtime and existing public behavior; retain Node typings on the latest 22.x release.
- Evaluate TypeScript 7.0.2 with strict checking; remove obsolete configuration only when an executable compiler diagnostic requires it. Retain the newest compatible compiler if the upgrade requires broader source/API migration.
- Resolve pnpm build-script permissions explicitly for required tools and keep the packaged Electron version consistent with the installed runtime.
- Rebuild web and desktop, package the Windows portable application, and run existing tests and parity without modifying expectations.

## Capabilities

### New Capabilities

None. Tooling maintenance; `.openspec.yaml` declares `skip_specs: true`.

### Modified Capabilities

None. Existing graph, UI, parsing, plugin and protocol contracts remain unchanged. Compatibility levels are regression-tested, not expanded.

## Impact

Root and external-dependency workspace manifests, pnpm lockfile/build policy, compiler configuration if necessary, and the packaging script. No graph schema or protocol migration, destructive database operation, or new graph writer. Rollback consists of restoring this change's dependency/configuration edits and reinstalling the former lockfile; existing operator edits must be preserved.

The pinned Logseq baseline remains be800f171172c259d4dd942346e4d247a0783738. Existing parity fixtures provide regression evidence. The already documented `UPSTREAM_PARSER_ORACLE_MISSING` remains an unresolved external prerequisite; do not skip, relabel, alter or archive over that failure. The previous carrier is archived and its control record is stale. This operator-directed CONTROL handoff uses current HEAD as a new frozen baseline, not to hide an active phase's changes.
