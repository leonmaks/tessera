# Bounded concurrency repair PRE request

Original POST FAIL is preserved as post-initial-fail.json/md. Real SQLite reproduction and permanent test concurrent-history-red.log show two old candidates fulfill and duplicate owned values; no production repair yet. New second regression verifies candidate/ordinary edit ordering. Smallest actual RED: 1 failed +1 passed selected concurrent contracts, 11 unselected cases, no helper/runner failure.

Repair scope unchanged: packages/outliner/src/index.ts, existing scoped tests/fixtures/docs only. One mutation scheduling lane serializes check+transact+history as described in amended design. Capture candidate data and history coherently, preserve single-use join/retry behavior; ordinary commands and inverse stack movement participate. No new entity model, new DB handle, raw RPC or extra directory scope. Existing invariants and original assertions/seeds/timeouts remain. New PRE must approve this bounded repair before production, then all own exits rerun and new fresh POST.

Full verify512/full parity38/BDD20 were real earlier passes but do not establish race safety and are not final repair acceptance. Closure stays blocked.
