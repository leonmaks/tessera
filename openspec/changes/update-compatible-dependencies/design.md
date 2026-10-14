## Context

See proposal.md. HEAD is 21392bc4afdf76e237a80559f5a8f0eca04334ec. The old carrier has been archived; its final control fields are stale. Before this request, the operator had modified packageManager, lockfile, pnpm build settings, and OpenSpec skills. Those skill files are admitted solely as preserved pre-existing process inputs and must remain byte-identical.

## Goals / Non-Goals

Goals: current stable compatible dependencies, reproducible installation, successful web/desktop build and Windows portable packaging, transparent regression evidence.

Non-goals: product source changes, new roadmap phase, graph schema migration, parity-oracle restoration, changes to archived evidence or assertions.

## Decisions

1. Use stable npm dist-tags and engine/peer metadata, updating all workspace manifests coherently. Node 22 is the oldest supported runtime, so use the newest @types/node 22.x rather than 26.x APIs. Existing Tiptap and esbuild releases are already latest. Refresh reachable transitive versions through pnpm's resolver; respect parent-package compatibility ranges.
2. Try TypeScript 7.0.2 with the existing strict configuration first. An obsolete option diagnostic must precede any compiler-config edit. Remove baseUrl and make path mappings explicitly relative if required. The initial compiler produced TS5102/TS5090 for those options; after that repair it produced TS2882 for the existing CSS side-effect import. Extend tsconfig.json's existing explicit types with standard vite/client declarations, keeping all strict and side-effect checks active. Do not disable strictness, add ignoreDeprecations, weaken assertions or rewrite product code. If broader incompatibility remains, evaluate stable 6.x, then retain 5.9.3 with recorded executable evidence if necessary. The config's textual TypeScript 5.9 context is historical; compiler replacement is explicitly authorized here.
3. Set esbuild's build permission explicitly to true. Permit Electron's runtime installation only if required by its published scripts. Change the existing packaging runtime constant to the selected Electron release; ensure packaged runtime and checksum source agree. No package script restructuring is required.
4. Preserve architecture: apps -> graph-client -> domain -> worker -> database/adapters. No mutation path is added; semantic commands, atomic transactions, revisions and stale/retry behavior stay unchanged. SQLite build1 -> build2 is an upstream packaging update, not an application schema migration.
5. Use existing BDD/unit/property/UI/parity suites. This maintenance adds no observable domain behavior and therefore needs no invented feature or tests that merely duplicate version strings. Gherkin acceptance below describes installation/build results; existing behavioral suites are the regression checks. Compiler diagnostics provide red-first evidence for any necessary configuration repair.
6. Executable compatibility selection: TypeScript 7.0.2 removes the Compiler API used by boundary-rules.mjs (ScriptTarget/createSourceFile); stable 6.0.3 preserves it. OpenSpec 1.14.1 makes existing long-requirement diagnostics strict failures (18 passed / 7 failed); latest 1.13.2 validates all 25 items. Playwright 1.64.0 does not discover the packaged application's first window although main-process diagnostics prove that it exists and loads tessera://app/index.html; latest 1.63.0 passes the unchanged packaged offline-restart test. Select these highest compatible preceding releases, preserving the application's sources and spec requirements.
7. During verification another operator session created eight planning/prototype files under add-individual-block-folding. Admit only their exact paths as read-only process inputs, fingerprint their bytes, and do not edit them or authorize their product implementation. These are concurrent planning artifacts, not dependency-maintenance output. Obtain a fresh PRE scope review and keep every production scope restriction intact.

## Acceptance scenarios

```gherkin
Scenario: Reproducible compatible dependency update
  Given the frozen manifest inventory and the Node 22 compatibility floor
  When current stable compatible dependencies are installed across the workspace
  Then the frozen lockfile installs successfully and strict typechecking passes
  And no unresolved required peer dependency is reported

Scenario: Application rebuild
  Given the installed updated dependency graph
  When build:web, build:desktop and package:desktop run
  Then the web bundle, desktop main/worker/preload bundles and Windows portable archive exist
  And the packaged Electron version agrees with the installed dependency

Scenario: Existing unavailable upstream parser oracle
  Given the unchanged missing pinned parser oracle
  When parity or full verification reaches that fixture
  Then the original UPSTREAM_PARSER_ORACLE_MISSING failure is reported
  And no test or fixture is weakened and no POST PASS or archive is claimed
```

## Risks / Trade-offs

- New compiler/runtime types may reject old configuration -> collect diagnostics and perform only the scoped config repair or document an incompatible major.
- Electron download/install may require external network -> use authenticated tool approvals and verified upstream checksums; do not disable TLS verification.
- A standing unavailable parser oracle prevents full green verification -> preserve its failure and leave final qualification/archive pending; successful builds must still be delivered.
- Existing operator skill edits fall inside the machine gate's full worktree audit -> explicitly admit their exact paths and fingerprint initial bytes, without editing them.

## Migration Plan

Fresh PRE review -> update manifests/build settings -> install -> strict compiler diagnostic/repair if needed -> build and package -> regression suites -> fresh read-only outcome review. Archive only after every required exit, including upstream parity, passes. Restore only this request's manifest/config edits for rollback; preserve the operator's pnpm 12 and skill changes. NEXT_PHASE_ALLOWED stays false.
