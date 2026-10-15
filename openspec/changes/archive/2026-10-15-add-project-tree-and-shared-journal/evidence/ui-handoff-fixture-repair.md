# UIH01 planning repair

The independent handoff FAIL remains unchanged with all 1398 original fingerprints verified before repair. Initial plan copies are ui-handoff-initial-plan. No production or test source changed.

Root cause: the initial exact enumeration searched WS07/WS30 and missed the final WS03 test, whose unavailable main/sidebar/search assertions also require a genuine missing-provider Given. The existing prepared task 5.1 already mandates explicit unsupported/missing-provider fixtures. The precise allowed fixture list is now WS03, WS07 and WS30 in the one already admitted workspace-sections.spec.ts path. Each will inject unsupported workspace capability while retaining the valid legacy editor and every original assertion/message/no-created-data condition. No assertion, expected value, timeout, seed, feature example, baseline or dependency changes are authorized.

This is a planning-only correction within the user-authorized UI implementation and prerequisite split. Fresh read-only handoff repair review is required before test preparation. Production additionally requires genuine RED, fresh PRE and actual phase:pre.
