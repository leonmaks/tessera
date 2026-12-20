# Retained test audit

Comparing the current test files against the immutable handoff snapshots found that adding guards to `tests/unit/rich-tables.test.ts` had accidentally replaced its three pre-existing tests. The original file was restored verbatim as a prefix, with the three new guards appended. Original assertions, values and bodies remain unchanged. The combined six tests pass in retained-original-table-tests.txt. This is a correction of an editing mistake, not permission to remove or weaken inherited tests. Final aggregate verification runs after restoration.

The final browser run before the last external-header repair passed66tests; the current complete run additionally includes independently authored Excel/Sheets-style fixtures and a caret-after-range regression. Earlier full-browser.json was interrupted by a production HMR reload and is retained as a failed run; it is not counted as final acceptance. All future final runs use frozen production sources.
