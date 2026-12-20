# Archive verification sequencing failure

The first `node .../check-archive-v2-r12.mjs` invocation exited1 at its initial `Active change still exists` assertion. The root started this dependent command while native Move-Item was still running in exec session67854. Both paths temporarily existed. No content/hash assertion or write was reached by the checker.

Root cause: orchestration failed to wait for the yielded move session to complete before invoking its dependent verifier. The move subsequently completed with actual exit0 and archive-action-r12.json records the outcome. The corrective action is to await completed move output before invoking the unchanged verifier. No source/test/evidence expectations, hashes or baseline were changed. Preserve this failure and require the full completed-archive integrity check, phase audit and fresh read-only closure review before claiming acceptance.
