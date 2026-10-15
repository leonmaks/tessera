# Repair admission RED provenance

Original independent POST FAIL1cd021e3 /5490 remains immutable in ui-final-post-gate-fail.json, with501 snapshots and two confirmed blockers. No production source changed: all12 r2 hashes and effective2531 prerequisite files independently exact after regression authoring. Original60/71 feature unchanged.

Unit RED: ui-post-findings-unit-red.log seven failures/five passes in12 tests. First same-path helper kept a stale snapshot port after external mutation, so its cache did not observe the new revision. Correct only this new Given: refresh the port from actual runtime.read after semantic history.undo, as the real client poll does. All assertions retained. ui-post-findings-unit-red-observed-revision.log again seven failures/five passes; same-path now observes the new worker revision and fails ready versus error, exposing the actual missing-target branch. No expected value, old test, timer, seed or production change. Meeting positive control passes.

Actual same-origin HTTP/Edge browser RED: ui-post-findings-web-red.log seven failures/one pass in8 tests, no retries. Missing/group route failures require explicit not-found and absence of editable/capture controls; Note/Task absence checks fail on rendered participant selector. Meeting selection is positive control and passes against real domain. Same-path undo starts with live current context and observes deletion through the real polling client. Traces/error contexts retained in ui-post-findings-web-red-failures.

Regression tests are mandatory in new PRE and current-source final acceptance. Root has not run phase:post, changed worker/domain/session/protocol/schema or archived anything. New fresh PRE and actual machine PRE precede production repair.
