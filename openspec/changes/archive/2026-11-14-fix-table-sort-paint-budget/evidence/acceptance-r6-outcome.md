# R6 full acceptance — FAIL and hard stop

The operator-authorized single R6 attempt was executed after acceptance-r6-fresh-review.md PERMIT_ONCE and integrity PASS. No additional page.create performance measurement, CPU/disk/USN diagnostic, cleanup, production change, test edit or retry was performed.

Completed required stages:

- Original100x20 input benchmark: PASS, one worker, zero retries.
- Predecessor BDD: PASS, exactly2 scenarios CEM07/CEM10 and8 steps; unchanged report validator PASS.
- Original88 browser command: FAIL,77 passed,1 failed,10 not run,0 flaky. The report's extra global error is the max-failures stop notification, not a second independently established defect.
- Within original88, original100x20 view/pinned-scroll benchmark PASS and original100x50 sort benchmark PASS. Sort:5000cells,seed20261113,20warmups,100 measured operations,maximum293.30000001192093ms against unchanged300ms limit, original600000ms deadline. Warmup values remain in raw evidence and are excluded only as the original test specifies. Earlier isolated264.4ms PASS remains separate.

The new failure is functional RTS216: “restored applied predicates are inspectable and unrelated view actions preserve a draft filter”. After applying a numeric filter to physical column1 and reloading, the original assertion expected column value"1" and repeatedly received"0" for5000ms. This occurs before the test's later unrelated-action/delayed-digest assertions. It is not page.create timing, sort timing or historical CEM01 navigation.

Raw evidence: acceptance-r6-remaining/original88-report.json, original88.log, original88.json; original88-artifacts/rich-block-table-views-RTS-1d3b1-ons-preserve-a-draft-filter/trace.zip and error-context.md; all original benchmark raw/progress/attachment files. Read-only extraction acceptance-r6-analysis.json preserves report errors, failed result, trace events and sort raw metrics. Trace SHA25624b43a99d57f002ee8d3d36122bae44cc6787149eed52a4b863c95abe1890eae.

Source inspection identifies separate asynchronous preference persistence/load and React condition-draft reconciliation boundaries in apps/web/src/rich-table-view-preferences.ts and rich-table-view-controls.tsx. The saved trace does not record actual localStorage writes or digest completion, so it cannot by itself distinguish a persistence race, restore rejection/invalidation, or panel draft synchronization. No specific cause or causal relationship to the bounded sort-projection repair is claimed. Those inherited production files are outside the six-file frozen repair scope; a repair requires explicit OpenSpec scope, BDD/permanent regression and fresh PRE before production edits.

The launcher stopped at this first required failure, consuming the one R6 authorization. Five remaining functional files,309-identity union, later BDD batches,parity,normalverify,desktopbuild/7suites,strictall/gateaudit were NOT RUN in R6. They are not PASS or waived. Tasks3.1/3.2 remain incomplete. OpenSpec verification, POST,phase:post and archive are not eligible. No further acceptance retry is authorized by this outcome.

All earlier failed runs and DENY reports remain unchanged. Historical R3 page.create remains NOT_REPRODUCED/cause unresolved; R5 remains FAIL/cause unknown. No successful current stage proves either timeout repaired. Vite ResizeObserver notifications remain in the unfiltered log; this report does not infer their cause or connection to RTS216.

CEM01 remains separate and unresolved: later navigation passes after C:space and npm-cache cleanup do not establish its historical cause or repair. CEM10 historical caveat remains despite current predecessor PASS. Operator-confirmed E:cleanup remains contextual, not proof of disk causation. NEXT_PHASE_ALLOWED=false and ARCHIVE_ALLOWED=false.
