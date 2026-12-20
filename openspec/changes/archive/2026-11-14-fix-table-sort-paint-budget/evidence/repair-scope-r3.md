# Concrete repair scope for fresh PRE

## Evidence and causal limits

The CSS isolation hypothesis is rejected: isolation-v1 ends394.4ms>300ms, three slow measured operations, no renderer exception/crash events. Row Paint events drop99→0 but render union mean132.785→135.793ms; overall mean197.806→201.547ms. Different host conditions/profile overhead prohibit attributing the maximum reduction445.7→394.4 to CSS. Original CSS and architecture decision stay unchanged.

Both diagnostic observation deadlines remain FAIL. Isolation-v1 eventual tracing-complete explicitly certifies dataLossOccurred:false, traceDropped:0,81452037bytes matching the file, after its deadline. Native736 samples valid, surrounding all120; no runtime exception/crash. Browser report's extra global error is the normal max-failures stop, not a hidden second test failure.

The saved CPU positionTicks and local Vite transform locate the preference cost at full-array string assembly/cache insertion. Original immutable row sharing already works: native read-only probe-projection-identity.ts executes120 actual sort commands, retains120 canonical table identities,100 canonical row identities,1 canonical attribute identity, but only2 serialized orders,603673bytes each. Full-table/array fragment caches therefore build and retain redundant large strings for otherwise unchanged native row orders. In isolation-v1 ordinal61 frozenJson self69.608ms; ordinal66 GC self61.52ms; ordinal113 GC self143.401ms. Those are sampled contributions, not an exclusive proof of all historical410ms. V2's layout-heavy maximum remains a separate observed contributor. The candidate addresses demonstrated duplicate allocation, and must pass original uninstrumented performance to be accepted.

## Exact production repair

Only `packages/editor-ui/src/rich-table-selection.ts`, specifically `rememberCanonicalRichTable`, gains bounded reuse of already-owned immutable canonical projections for exactly the same native table markup and identical native child-row references in the same order. Keep a maximum32 recent pairs of WeakRef(native table)/WeakRef(canonical table), remove dead entries, promote a matching entry while refreshing its native reference, otherwise preserve existing freeze-and-register behavior. Match native `sameMarkup`, childCount and every child reference; do not match merely by a hash, text, sort column or JSON equality. Table metadata and marks must match, edited/replaced rows must miss. `rememberCanonicalRichTable` is an internal adapter used by the already validated native sort command, not an untrusted payload entry point. Existing canonical parsing/validation, immutable-input assumption and graph authority remain intact.

No CSS, timing observer, preference-store code, domain sorting, graph/worker, transaction, persistence, validation proof, selection, scrolling, save scheduling, original test or fixture changes. Draft capture remains synchronous; each original semantic operation and revision remains distinct. Canonical sharing is a derived immutable projection only. Weak references and32-entry bound prevent a new strong owner of graph/history data. Update only the explicit derived-projection note in `docs/ARCHITECTURE.md`; retain the existing row-isolation decision.

## Regression before production

Install the four reviewed proposals without modification:
- proposed-sort-projection.test.ts → tests/unit/table-sort-projection.test.ts
- proposed-sort-projection.json → tests/fixtures/editor/table-sort-projection.json
- proposed-sort-projection.feature → tests/bdd/features/table-sort-projection.feature
- proposed-sort-projection.steps.ts → tests/bdd/steps/table-sort-projection.steps.ts

Exact RED command: `pnpm test tests/unit/table-sort-projection.test.ts --maxWorkers=1`. Expect STP01 to fail only at120 canonical identities versus2 after checking exact complete canonical content for all120 real native commands; STP02 must pass edited-row and metadata separation. Any import/schema/error mismatch is inconclusive and requires repair/review, never counted as the intended RED. This small mixed6×3 fixture is a structural regression; it does not replace/reduce the unchanged original100×50 browser benchmark. Its metadata retains the historical seed/size/hash/budget/410ms. No production edit until fresh PRE and actual phase:pre plus this expected RED.

## Acceptance, all required, no retries

1. Same unit command GREEN, then the exact8 related unit/contract paths in acceptance-r2.json; full verify also covers all existing property/contracts and validation suites.
2. Freeze the six owned production/doc/test files. Run the original uninstrumented100×50 sort once, same test name/seed/cell count/warmup/sample/budget/deadline, workers1/retries0/max-failures1. No NODE_OPTIONS profiler or CSS override. Failure stops progression for causal repair/new review.
3. Complete original affected browser identity set from all8 actual files: compact-editor-menu, editor-menu, rich-block-tables, rich-block-table-views, rich-editor-section, rich-nested-sections, rich-section-insertion, rich-typography. `ui-inventory.json` freezes collection before PRE. Run each functional file serially, excluding only the3 performance identities that run separately as unchanged original benchmarks. Explicit identity-union audit must cover every collected test exactly once, including CEM01; do not silently inherit a previous production PASS.
4. Both other original benchmarks:100×20 mount/type/paste and100×20 view/pinned-scroll, with all original limits and counts. Exact BDD tags, focused unit/contract paths and7 desktop suites are frozen in acceptance-r2.json. Run all these, desktop build, `pnpm test:parity`, normal `pnpm verify`, strict OpenSpec and phase audit through run-acceptance-r3.ps1. The new regression file is intentionally absent until PRE; all other frozen paths already exist. No failed-save auto retry, background host cleanup or file baseline change.
5. Full inherited integrity before/after; all old archives and CEM01 artifacts immutable. Fresh OpenSpec verification, independent POST, actual phase:post, no-delta archive, independent archive closure. CEM01/CEM10 caveats survive every stage. Next phase remains disabled.

## R2 superseding acceptance partition

Preserve every R1 diagnostic/limitation and the exact production/regression proposal. Fix only Cucumber formatter paths (relative paths); preserve unexecuted R1 launcher. The 309 identity union is the full historical three-file88 (after original @table-view-coordinate-options BDD predecessor), plus five other functional files and the original100×20 input benchmark. The100×20 view and100×50 sort benchmarks remain in their original88 order without exclusion. The initial isolated sort remains an additional focused acceptance and is excluded from this union to avoid duplicate identities. Preserve its result independently. All cases use1worker/0retries/maxfailures1; no CPU/CSS observer in acceptance. See pre-r1-followup.md for the honest review-model metadata distinction. Fresh PRE before all source installation remains mandatory.

R3 planning-only correction: structured PowerShell argument contains one regex backslash for the word boundary; every Cucumber report must contain executed passing scenarios, exact5 compatibility scenario names (RES04-01 has2 existing scenarios), exact2 predecessor scenarios and both new STP scenarios in the main BDD batch. Native and report-validation exits are retained separately; either failure produces a FAIL receipt and stops. This prevents zero-scenario false success. R1/R2 launchers stay unexecuted and immutable; only R3 may be executed after fresh PRE. No test source, assertion, timeout or performance budget is changed.
