# Untouched empty confirmation regression

The independent fresh POST FAIL is retained byte-for-byte in post-review-empty-confirmation-fail.json. New browser regression red-empty-confirmation.txt reproduces untouched leaf retention after Ctrl+Enter before the production repair.

Root cause: the approved RichBlock mutation guard stops an initialization-only onDraft callback. A newly activated empty block therefore has neither pending nor committed document. commitRich already captures a valid canonical document, but its empty branch invoked settleBlock without that document; settleBlock returned without issuing the existing semantic settle command.

The bounded repair passes the captured canonical document in that branch. It is within the existing inert-reactivation PRE scope: the frozen design explicitly requires unchanged empty-leaf settle semantics and forbids command/schema/history changes. No additional production path is changed. The permanent browser regression checks leaf removal, preservation of an empty parent with a child, unchanged child payload and retained child own-fold preference.

The earlier complete BDD native-tool PASS was recorded before this repair. Final acceptance requires rerunning gates on repaired source and obtaining a distinct fresh read-only POST review.
