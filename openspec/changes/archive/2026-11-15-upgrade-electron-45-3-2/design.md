# Design

## Context

See proposal.md. Current phase control is an archived Phase07 HANDOFF_REQUIRED checkpoint. fix-cem01-navigation-startup remains an unrelated unresolved investigation. A new reviewed handoff is mandatory. Inherited changes include pnpm-lock.yaml and must be preserved bytewise except its Electron resolution.

## Goals / Non-Goals

Upgrade the development and shipped Windows/Linux x64 Electron runtime together. Do not change application logic, native shell permissions, persistence, protocol, test budgets, browser drivers or existing expectations. No next roadmap phase, Git commit or external deployment.

## Decisions

Use exact 45.3.2 pins at the existing locations; avoid unrelated refactoring. Generate the lock through pnpm, verify that unrelated resolution entries are preserved. Inspect installed binary version independently of package metadata. Preserve existing apps -> domain -> worker -> adapters direction and worker authority. No new graph mutation path; existing atomic semantic command/revision sequence is unchanged. No distributed retry changes.

Before edits capture inherited dirty-file hashes, HEAD, baseline, phase control and the three rollback files. Only upgrade-owned paths and control may change. Process scope entries for inherited files are accounting, never edit permission. Fresh read-only PRE must approve the separate Phase11 handoff; if it cannot, stop at planning. Use truthful GPT-6 frontier family identity (exact serving variant unavailable), without pretending to be a matrix model.

BDD first: manifest, lockfile, installed Electron and packager all identify45.3.2; native editing/persistence/isolation behavior survives. Add a Vitest regression reading the actual manifest, installed metadata and packaging version, then record expected RED on44.7.0 before dependency edits. BDD executes the agreement check; existing native suite and packaged binary version provide integration evidence rather than mirroring implementation with additional tests. Existing property and differential suites remain unchanged.

Commands: node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/electron-version.test.ts; node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags @electron-upgrade; pnpm build:desktop; pnpm test:desktop; pnpm package:desktop; packaged Electron -p process.versions.electron using ELECTRON_RUN_AS_NODE=1; pnpm test:parity; pnpm verify; strict OpenSpec validation; actual phase:pre and phase:post. Capture logs with exit codes. Any unexpected required failure stops acceptance and archive; classify it rather than retrying until green. A package download failure is an environment blocker, not a passing upgrade.

## Risks / Trade-offs

- Sandboxed preload polyfills removed in45: current preload only imports contextBridge/ipcRenderer; native tests must confirm behavior.
- Chromium change can affect layout/editor behavior: run the existing entire desktop suite unchanged.
- Network/install scripts: allow only the required official Electron installer if blocked; do not broadly enable dependency scripts or bypass integrity.
- Existing failures may block verification: retain them and report incomplete acceptance; do not expand upgrade scope to repair them.

## Migration Plan

No data migration. Update exact pins, regenerate/install lock preserving inherited dependencies, build/test/package and inspect binary. Obtain POST only after all required checks pass. Archive with no spec sync only after hard POST. Preserve the old checkpoint and leave next-phase authorization false. Rollback is the captured dependency/packager state, with no user data deletion.

## Reviewed resume: official cache recovery

The operator explicitly requests resolving the download and completing all checks. Node fetch and PowerShell HTTP clients reset TLS to the official asset; system curl.exe with ordinary TLS verification receives302 then200 from the same GitHub release. The exact TLS implementation cause remains unproven. Downloading the official Windows ZIP via curl succeeded; SHA256 matches the embedded checksum cd1ab0d49c2f76838c0c9ff75afefb4d9d85ca59036691932bf35be8eceba98b. This is a client/cache environment repair, with no application changes or weakened transport validation.

Use evidence/install-cached.mjs to recheck the embedded SHA256, copy the ZIP into the normal @electron/get cache using its Cache.getCachePath method, then execute the unchanged official electron/install.js. The installer independently validates cached bytes. No mirror, remote-checksum override, TLS bypass, global build permission or hand-written installed metadata is allowed. The existing packager finds that same verified default cache. Record actual process.versions.electron before acceptance.

The earlier external cleanup plan is now absent; rerun the original immutable integrity checker without recapture. If it reports further unrelated drift, document the exact paths and provenance and require reviewed reconciliation rather than excluding them. Preserve all previous failed evidence. Execute acceptance commands sequentially, preserving each exit code; sandbox environment restrictions may be diagnosed and retried only with a documented environment correction and fresh review where required.

## Explicit Phase07 test dependency repair

Full native acceptance failed46PASS/1FAIL with ReferenceError __name in holdDesktopContent. The trace and error context are preserved in evidence/desktop-failure-v1. Static inspection identifies scripts/editor-host.ts registering tsx while cross-shell starts Vite; the subsequently loaded spec can be transpiled with esbuild keepNames. Transforming the actual callback reproduces an outer __name helper around state.restore arrow. Serializing that callback into another realm cannot access the outer helper. After worker restart journal/event cases passed; this does not waive the first failure. The exact runtime ordering is inferred from the sources and worker restart, not independently traced.

Authorize only tests/desktop/rich-block-table-views.spec.ts, replacing `restore:()=>{window.fetch=original;}` with the equivalent `restore(){window.fetch=original;}`, and a permanent tests/unit/desktop-content-gate.test.ts. No Vite/runtime source change. The regression extracts the real helper via TypeScript AST, transforms with esbuild keepNames and executes serialized callbacks in an isolated vm realm; it asserts selected semantic content request blocking, unrelated request pass-through, single release and restoration. Record expected __name RED before the one syntax change and require GREEN afterwards. Existing native assertions/scenarios/timeouts remain bytewise unchanged. This is an explicit reviewed previous-phase test dependency repair, not a product contract change.

Add those two exact paths to control. Preserve the old desktop spec in evidence/before-rich-block-table-views.spec.ts; supplement the original integrity audit with evidence/repair-integrity.mjs, which accepts only the two expected original-audit findings after independently proving the old snapshot hash and exact single replacement. Every other inherited hash and addition remains enforced; no baseline recapture. Commands: direct Node+shim Vitest run tests/unit/desktop-content-gate.test.ts; full pnpm test:desktop again after GREEN, then all previously required acceptance. No retries-until-green or broader repairs under this decision.

### RCA after second native run

Second native acceptance again46PASS/1FAIL: repaired view callback passed, but the next rich-block-tables.spec.ts page test has the identical restore-arrow callback and failed __name; journal/event passed after worker restart. Preserve test-desktop-v2.log and desktop-failure-v2. Stop the narrow patch loop and classify root cause as test-driver serialization/integration: esbuild keepNames wraps inferred-name functions with outer helpers, whereas page.evaluate ships the function text into another realm. scripts/editor-host.ts global tsx registration explains the sequential-import sensitivity (causal runtime ordering remains inferred). Inventory of actual desktop callback object literals identifies only these two restore arrows; type annotations and outer test-driver methods are not serialized callback code.

Authorize additionally only tests/desktop/rich-block-tables.spec.ts with the identical one-substitution repair. Expand the permanent regression to extract that actual inline page.evaluate callback using TypeScript AST and exercise the same gate/release/restore semantics in a separate realm. Expected next RED is one existing case PASS and the new inline case failing __name; after repair both must pass. Preserve original second-file snapshot. The revised integrity wrapper accepts exactly three findings (two old desktop files and one new unit file), independently pinning both old snapshots and exact one substitution per file. No application/global loader/source fix, fixture/budget/assertion changes, cache deletion or baseline recapture. Fresh PRE and hard PRE required before expanded test edit or second syntax repair, followed by unchanged full acceptance.

## Full-verify environment repair

Full native47/47, actual newly packaged offline1/1, and dedicated parity49/49 passed. First full pnpm verify passed boundaries/specs/phase gate/typecheck, then1004PASS/13FAIL over222files. Preserve verify.log. Three failures explicitly report missing POSIX shell: Git is installed on D:, while the test's fallback expects C: or sh on PATH. D:/Program Files/Git/usr/bin/sh.exe independently executes --version successfully. Append that existing directory to only the verification process PATH; change no tests or machine-wide settings.

The other failures are 5/30-second timeouts and downstream closed-browser errors under16 available workers; query parity passed separately. Resource contention is a hypothesis, not a proven code defect. Run the exact eight failed files once as diagnosis with VITEST_MAX_WORKERS=1 and the corrected PATH, retaining all original timeouts, seeds, run counts, cases, assertions, isolation and performance budgets. The installed Vitest5 resolver explicitly supports VITEST_MAX_WORKERS. If focused diagnosis passes, run the complete literal pnpm verify with that same declared per-process environment once. No tests may be skipped or patched; no caches/processes may be cleaned to manufacture PASS. If diagnosis or full verification fails, stop and classify new evidence before further action. This scheduling intervention changes concurrency only, not observable behavioral contracts or limits; report the environment with acceptance rather than claiming default16-worker PASS. Require fresh read-only PRE/hard PRE before execution.
