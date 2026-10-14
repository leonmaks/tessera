# Admission RED (2026-10-14)

No production edit has been made by this change. Source snapshots and fingerprints are in `red-manifest.json`; source predecessor bytes are in `source-baseline.json`.

- `red-unit.log`: actual exit 1; existing route table assertion expects `/projects` but receives undefined. Ten retained route tests pass. Three new pure module suites fail to import because their implementations do not yet exist; these are smoke RED, not behavioral assertion evidence.
- `red-browser.log`: actual exit 1; sandbox Edge launch failure. Infrastructure failure is not behavioral RED.
- `red-browser-native.log`: actual exit 1 with authorized native browser launch. WS01 fails on missing `navigation[aria-label=Разделы]` after the existing topbar is visible. WS11 creates and edits an actual page, holds the semantic content request unresolved, then observes URL `/pages` instead of the source UUID page. This is the genuine save-before-transition RED. WS03 cannot click the absent Projects link.
- `red-bdd-ws01.log`: initial mapping defect (`^` incorrectly anchored Playwright's qualified test title); not accepted as behavior evidence. The mapping was corrected before the full run.
- `red-bdd.log`: actual exit 1; 44 compiled scenarios, 225 steps, zero undefined steps. Three retained sidebar examples pass; 41 fail. WS01 and WS11 execute the real failing browser assertions above. Not-yet-authored mapped checks explicitly fail selection and do not pass vacuously. Remaining scenario-specific assertions must be authored and run RED before their related production steps, and every mapping must execute passing assertions for final acceptance. This run is not evidence that all behaviors already have meaningful assertion RED.

Tasks 1.2/1.3 record executable bindings plus the required minimum admission RED, not final test coverage. Full WS and retained regression acceptance remains tasks 2–5. No failed infrastructure/missing-test result is relabeled PASS. Original failure logs remain immutable.
