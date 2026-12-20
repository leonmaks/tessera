# Implementation progress — stage1 (not completion evidence)

## Gates and baseline

- User-authorized handoff: independent HANDOFF PASS (`/root/tables_handoff_review`).
- Independent fresh PRE PASS (`/root/tables_pre_review`), exact47-artifact reviewed map retained in pre-implementation-gate.json.
- Machine phase:pre PASS in phase-pre.txt. Baseline unchanged; active record IMPLEMENTATION, next phase/archive disabled.
- Baseline full pnpm verify:197 files/816 tests PASS (baseline-verify.txt), using real Git MSYS shell outside sandbox and VITEST_MAX_WORKERS1. No assertions, counts, seed or time budgets changed.

## Test-first work actually executed

- Empty1x1 table RED: runtime settlement removed it; retained empty-table-red.json and BDD RED. Shared validated structural-content predicate then made model/runtime/restart tests GREEN. Empty text/sections retain existing rules; tables are not preserved by artificial text separators.
- Table authoring factory/guards RED preceded new module; headers/dimensions/opaque preservation have native-schema regressions and generated properties.
- Header-orientation property failed at seed20261112 on1x1 left header. Preserved fixture left-header-single-column.json; view-only row kind preserves canonical cell-header versus whole-header-row identity.
- Degenerate matrix growth needs both independent orientations. Existing schema1 table attrs carry namespaced tesseraHeaderRows/tesseraHeaderColumns booleans; no row/column graph UUID or schema migration introduced. Foreign table attrs are carried in view-only original-attrs metadata and restored, never emitted as DOM attributes. This is storage encoding inside the existing generic attrs contract; behavior/scope is unchanged from PRE.
- Real native schema revealed default attrs insertion. Tests were corrected to exercise the actual existing save pipeline (`sectionDocumentFromEditor` then canonical adapter), preserving expected original bytes; no expected data/tolerances were weakened. The actual ordered-list default-attrs loss has its own RED/GREEN regression and view-only original-list metadata.
- Opaque cell RED: unknown native node could not instantiate. A readable, atomic editor-only node now preserves the exact original subtree while the neighboring supported cell remains editable. Editor projection is restored before the authoritative canonical save.
- New-row width RED: inserted cells lacked existing column width. Inserted rows now inherit widths; the command regression is permanent.
- TSV property failed at seed20261114 on two empty single-column rows. Serializer now writes a record terminator; trailing-empty-one-column.tsv retains the reproducer. Quoted tabs/newlines/quotes/empty grids are tested without changing the seed.
- Commands/state tests use the owning editor package's installed ESM entrypoints. An initial CJS test-loader import created a distinct TextSelection class; the fixture loader now uses the real ESM classes, not a production workaround.

## Actual browser evidence

All browser tests use isolated Edge profiles and test graphs. Clipboard tests dispatch DataTransfer/ClipboardEvent into the real handlers without modifying the user's system clipboard.

- table-create-keys-ui-green.json: creation of a matrix in one block, table-first Tab retaining neighboring cell text, empty1x1 commit/reload all PASS.
- table-clipboard-ui-green.json: TSV rectangle growth, ragged rejection without mutation, clear range retaining dimensions, literal paste in one cell all PASS.
- table-reader-focus-green.json: accessible top/left header scope and exact empty-cell reader activation, plus empty-table regression PASS.
- table-foundation-complete.json:55 unit/contract/property/codec checks PASS at that checkpoint; later additions have their own retained reports.

## Outstanding

This document does not claim all33 tasks, all43 BDD scenarios, all table commands, pointer resize, full interchange, performance/accessibility matrix, Electron lifecycle, final parity, POST or archive complete. Current phase tasks remain authoritative. Foundation full verification is a separate checkpoint log; final verification must rerun after subsequent changes.

## Acceptance progress — 2026-11-13

The preceding section is the retained intermediate checkpoint, not the current feature inventory. All stage1 production features are now implemented. Browser69tests passed in final-browser-v2.json; pinned parity28files/48tests passed; Electron3surface lifecycle tests passed; BDD43scenarios/175steps passed in final-bdd-v2.txt. Full verification206files/866tests passed before the last conformance additions. The following findings and repairs are retained rather than hidden:

- BDD stdout included Vite dependency-optimizer messages before JSON in two otherwise passing child runs. The bridge now uses the reporter's separate JSON file; two selected scenarios then all43 passed. No test result assertions were removed.
- A selected cell had no visible background despite correct CellSelection. range-presentation-red/green proves the added background/inset stroke. This is view-only.
- Final conformance tests distinguish width as the sole reason to use HTML and reimport empty1x1 none/left/matrix plus otherwise-simple resized tables through the real browser importer. They pass without production changes.
- The labelled new-paragraph control inherited the heading type when splitting at its middle. The focused RED and full-verify-v2 FAIL identify the same new assertion; a single chained split/setParagraph fixes it, with17targeted tests passing. No existing expected values were changed.
- The original three tests in rich-tables.test.ts were restored unchanged after an accidental replacement; six combined tests pass. The inherited preservation audit confirms3719unowned files unchanged, no unexpected changes, and the original test file retained verbatim as a prefix.

Final aggregate commands are rerunning on the final frozen implementation after that one command repair. This document does not substitute for final command exits, OpenSpec verification, fresh POST or archive eligibility.

## Final repaired freeze and independent complete-source clearance

All six independent rejected POST reports and exact input snapshots are preserved unchanged. Their repairs retain mandatory graph authority, empty-table decision, history semantics, immutable limits/seeds and unchanged performance budgets. The final39-file freeze has109focused tests,40native command tests,2new actual browser explanation regressions and strict TypeScript passing; earlier geometry/profile cases also passed6actual browser regressions. The source map/architecture decisions and all31RBT test mappings remain explicit.

A seventh fresh read-only context completed a full review of18production paths,14test/BDD paths and7fixtures against11requirements/43scenarios, independently checked39frozen and47PRE fingerprints plus3719unowned entries and original3tests, and found no actionable source blocker. post-r7-source-clearance.md is strictly source clearance, not final acceptance or archive permission. Final serial commands are verify-v12, parity-v8, desktop-v10, browser-v12, BDD-v11 and retained-v8. Their completed actual results must still precede final POST/machinePOST and ordered closeout.

## Actual final implementation acceptance on the39-file freeze

The complete serial acceptance exited0 on these unchanged bytes: final-verify-v12.txt206files/907tests; final-parity-v8.txt28files/48tests using pinned native graph execution; final-desktop-build-v10.txt and final-desktop-v10.txt3Electron tests; final-browser-v12.json89expected/0unexpected/0skipped/0flaky; final-bdd-v11.txt43scenarios/175steps with43retained child reports; retained-editor-regressions-v8.json108expected/0unexpected/0skipped/0flaky. acceptance.json records exact log fingerprints and qualifications. The structural/inherited audit passed39files,3719unowned entries and original3tests retained.

Actual native-input performance: mount1201ms, p9559.400000005960464ms, paste255.90000000596046ms;100measured native keydowns after20warmup; unchanged1500/100/1000ms budgets. No source/test changes followed complete independent source clearance. Task count31/33 after actual acceptance: only10.2independent/machinePOST and10.3specsync/archive remain required ordered lifecycle actions. No implementation author self-approval is claimed. Final immutable manifest and independent POST precede any main-spec write.
