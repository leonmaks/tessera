# Performance root-cause analysis
Classification: environment / inherited baseline performance budget, not command semantics.

The first run overlapped the native oracle: mount 1807ms, input p95 131.4ms. Isolated candidate: mount 1516ms, p95 107.1ms, paste 402.2ms. A controlled diagnostic restored all four frozen original menu files for the same unchanged test: mount 1530ms, p95 99.2ms, paste 369.4ms; it also failed the 1500ms mount budget. Current production files were then restored byte-for-byte, with SHA256 checks in baseline-experiment.json. The benchmark never opens the toolbar. No production fix, test threshold, fixture, input count, warmup or seed was changed.

The failure reproduces before this change and is close to host timing limits. No patch loop is appropriate. Run remaining required checks without concurrent resource-heavy work, then one final isolated performance check after caches stabilize. Keep all failed evidence. Archive remains forbidden while any required result is unresolved.
