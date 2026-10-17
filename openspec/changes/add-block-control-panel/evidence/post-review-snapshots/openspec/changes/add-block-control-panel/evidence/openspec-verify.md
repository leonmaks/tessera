# OpenSpec Verify

Active change add-block-control-panel, phase07, with explicit bounded read-only metadata repairs in phase01/06 approved by fresh PRE. Frozen baseline03dc413; prior uncommitted refine-editor-menu-surface is retained. Source/tests are frozen for final review.

## Contract mapping
- EntityTimestamps read is in GraphDatabase/shared SQLite core. One grouped read derives creation from existing entity.created_at and modification from the latest datom transaction by tx id, including retractions and bounding initial time by creation. UUID and safe nonnegative numbers are validated, result frozen. No schema/facts/transactions/revisions are written by this read; Node and OPFS share the implementation.
- Optional createdAt/updatedAt epoch-ms fields are runtime-validated by editorSnapshotSchema; worker assembles them under existing serial ownership with contents/revision. Old snapshots remain valid, malformed times rejected. UI uses no clock authority or raw DB access. Existing command/publication semantics unchanged.
- BasicBlockView renders an always-present20px noneditable panel below text. Existing details/summary now occupies its left side only for parents, same down/up11px triangle and activation semantics. Font10 labels on right use the same CSS gray token as Журнал breadcrumb; local YY.MM.DD HH:mm is presentation only, ISO datetime carries exact epoch. Missing metadata shows —. Parent text no longer reserves a marker column. Existing resize edge remains below panel; text-only chosen/auto height, clipping and inline indicator remain unchanged.
- Unit contracts cover persisted creation/modification, retraction, unrelated changes, replay, rejected transactions, read immutability/reopen, controlled-clock undo, legacy/malformed snapshots, exact formatting and footer read/edit placement. Existing undo test preserves exact every-old-field equality while asserting new metadata separately, as planned before production.
- Real browser footer scenario covers short/long/multiline/nested read/edit layouts, exact20px geometry, font/color/right placement, independent Intl formatting/ISO values, pointer/Enter/Space, menu/editor identity, preferred text height, no graph writes from view changes, content-edit modification time, and reload.
- Additional real OPFS worker integration verifies semantic insert/update, exact replay/read snapshots, unchanged durable graph and timestamps across close/reopen, and explicit session undo reset. Initial new-test assertion conflated ephemeral canUndo with durable snapshot; original failure/trace and independent reviewer-approved diagnosis/repair are preserved under opfs-session-history-failure. No production/tolerance/fixture/seed change was used to repair that assertion.

## Executed evidence
- pre-implementation-gate.json and machine-pre.log:PASS before new tests/source.
- unit-red.log:4 genuine metadata/formatter/schema failures before production; metadata-green.log32 focused contracts PASS.
- footer-unit-red.log and footer-browser-red.log:missing-footer RED before UI; footer-unit-green.log10 unit PASS, footer-browser-green.log1 UI PASS.
- regressions.log:47 menu/basic-journal/height/browser-worker browser checks PASS, retries0. The later-added OPFS case separately passes in opfs-timestamps-final.log (1 additional check), for48 total distinct checks; do not relabel this as one48-test invocation.
- bdd.log:2 scenarios6 steps PASS.
- verify.log:145 files636 tests PASS; includes boundaries, specs, safe gate and typecheck. Process PATH includes installed D:/Program Files/Git/usr/bin and VITEST_MAX_WORKERS=2, matching prior established environment; no tests/seeds/timeouts changed for environment.
- parity.log:21 files41 tests PASS. Existing compatible:false/test-double provenance remains explicit; operator UI has no upstream visual equivalent and these results do not claim upstream visual equality.
- openspec-all.log:40 items PASS,0 failed.
- build.log:desktop build PASS (local build, no release packaging/publication).
- typecheck-final.log and diff-check-final.log:PASS; CRLF-aware whitespace check has only existing line-ending conversion warnings.
- Screenshot visual inspection of browser/block-control-panel-reading.png and block-control-panel-editing.png confirms requested surface.

No architecture authority decision changes; new metadata is a read-only adapter extension, documented in change design. No unresolved required failure remains. Fresh POST and actual machine POST are the final transitions. No commit/archive/main-spec sync/next phase is authorized by this report.
