# Primary checkout integration qualification — 2026-10-13

Compatible dependency maintenance completed before the transfer. The primary checkout runs individual own-content folding with the imported foreign-confirmation regression repaired under a fresh bounded PRE. Nine imported files remain byte-identical to source; the four explicitly reviewed repair exceptions are main.tsx and the own browser/BDD fixture mapping. Initial13-file exact-transfer proof is retained in preservation-before-repair.json; documentation history remains append-only. All66 frozen dependency/configuration/skill/original-planning artifacts match capture; prior phase control is preserved byte-for-byte in primary-control-before.md (67 original files total).

| Command | Outcome | Local raw log |
|---|---|---|
| pnpm test:e2e tests/e2e/session-restore.spec.ts --grep long list restores scroll position --retries=0 | PASS | primary-scroll.log |
| pnpm test:e2e tests/e2e/block-content-folding.spec.ts --grep supported marked text and hard breaks --retries=0 | PASS | primary-marked.log |
| pnpm test tests/unit/block-content-folding.test.ts tests/unit/block-content-view.test.tsx tests/unit/session-codec.test.ts tests/property/block-content-folding-invariants.test.ts tests/property/session-zoom-invariants.test.ts | PASS | primary-focused.log |
| pnpm test:e2e tests/e2e/block-content-folding.spec.ts --grep untouched folded confirmation --retries=0 | PASS | primary-foreign.log |
| pnpm test:e2e tests/e2e/caret-activation-reset.spec.ts --retries=0 | PASS | primary-caret.log |
| pnpm test:e2e tests/e2e/block-content-folding.spec.ts --retries=0 | PASS | primary-browser.log |
| pnpm verify | PASS | primary-verify.log |
| pnpm test:parity | PASS | primary-parity.log |
| pnpm test:bdd | PASS | primary-bdd.log |
| pnpm test:e2e --retries=0 | PASS | primary-e2e.log |
| pnpm exec openspec validate --all --strict | PASS | primary-specs.log |
| pnpm build:web | PASS | primary-web.log |
| pnpm build:desktop | PASS | primary-desktop.log |
| pnpm package:desktop | PASS | primary-package.log |
| pnpm test:desktop --retries=0 | PASS | primary-desktopui.log |
| pnpm check:phase-gate | PASS | primary-audit.log |

Final repaired-primary acceptance: focused76; own-browser23 plus unchanged standing caret-reset suite; verify111 files/472 tests; parity17 files/36 tests; fullBDD191 scenarios/842 steps; fullweb161 passed with the one unchanged pre-existing backlink fixme; desktop25. All browser runs use retries0. Full verify uses supported process VITEST_MAX_WORKERS=2 with unchanged deadlines/assertions/fixtures; initial browser-sandbox launch, high-load worker-start and genuine foreign-confirmation failures remain preserved. Both standing and folded foreign regressions precede production repair. Earlier successful primary runs remain under pre-repair-acceptance and do not replace final repaired-source qualification. Strict OpenSpec, web/desktop builds and updated Windows portable packaging passed. Raw logs are local ignored evidence, independently hash-checked by structured command results.

The original completed worktree change and its permanent RED/repair/review history are retained under evidence/source-change. Original root add-individual-block-folding planning and all update-compatible-dependencies artifacts remain unchanged: the integration carrier is the active transfer record, not a rewrite of their historical reports. The original source reports qualify that source worktree only; current primary qualification is recorded above and has received its own fresh independent POST PASS and actual machine POST PASS.

A prior exact mark-span selection assertion failed once; its trace and failure remain preserved, and unchanged isolated plus entire23-case reruns passed without edits (marked-selection-rerun.md). Current delta and BDD have the same42 scenario names under11 requirements. See evidence/scenario-map.md and openspec-verification.md for exact shipped-check mapping; original41-case source mapping remains immutable under source-change. Folding changes only own content: descendants, tree collapse, worker/domain/editor-core, graph schema and pinned upstream provenance remain unchanged. The bounded guard refresh restores newer canonical input on untouched confirmation without replacing the active editor or losing draft priority/opaque payload/empty settlement. This remains explicit candidate product-extension evidence, not new upstream L5 equivalence or native OS clipboard/IME qualification.

The required full-web scroll-session assertion also failed once before its unchanged isolated rerun passed;44.013ms old-payload read versus unchanged300ms debounce is retained in scroll-session-trace-inspection.json and scroll-session-rerun.md. The final full-web acceptance above is an unchanged retries0 rerun; earlier failure remains preserved.

Fresh independent POST and actual phase:post passed (primary-post-initial.log); all8 transfer/repair tasks are complete. Final bookkeeping receives a fresh fingerprint recheck and a second actual machine POST without further production changes. No archive, main-spec sync, Git commit, worktree removal or next phase is performed by this request.
