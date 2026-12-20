# Proposal

## Why

The operator requests Electron 45.3.2. Development and portable packaging currently pin 44.7.0 separately; changing only the dependency would leave shipped binaries behind.

## What Changes

- Upgrade exactly to 45.3.2 in package.json, pnpm lock resolution and the portable packager.
- Prove manifest/installed/packaged runtime agreement and preserve native desktop behavior with existing acceptance tests.
- Obtain a separate Phase11 PRE checkpoint before source edits. Preserve unrelated investigation and every inherited failure; do not claim this upgrade repairs CEM01 or table performance.
- Repair the observed desktop acceptance callback serialization defect in the inherited Phase07 test dependency only after fresh PRE: change the fetch-restoration arrow property to an equivalent object method and add an isolated-realm regression. Application behavior and all native assertions/budgets remain unchanged.
- The same reviewed repair also covers the second identical callback in rich-block-tables.spec.ts, discovered in the second full run; RCA and exact two-file inventory are recorded before another edit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. skip_specs:true: dependency maintenance under existing desktop-cli-runtime and repository-harness contracts; DB-first compatibility, semantic commands, security settings and legacy file compatibility do not change.

## Impact

Scope: package.json, pnpm-lock.yaml, scripts/package-desktop.mjs and upgrade-specific tests/BDD. No schema/protocol migration. Rollback restores the three captured pre-upgrade files and installs with the frozen lockfile; never roll back user graphs. Electron reference: https://www.electronjs.org/blog/electron-45-0 and https://releases.electronjs.org/?channel=stable . Logseq baseline remains be800f171172c259d4dd942346e4d247a0783738; existing full parity corpus must pass without modified fixtures or tolerances.
