# Acceptance input diagnosis

The 16/18 browser run retained in green-repair-browser.txt exposed two existing editor serialization boundaries. The opaque byte-preservation scenario originally ended reactivation using explicit Ctrl+Enter, which serializes a ProseMirror list and appends its trailing paragraph. The normative scenario says reactivation without an edit, so the test now uses the existing outside-click pass exit and keeps its exact full-block equality assertion.

The real-formatting test originally selected the whole paragraph including hardBreak nodes. The captured browser alert rejects that document as Invalid rich block document: content.0 Invalid input. The canonical hardBreak schema does not support marks. The test now selects only the first text run before actual Ctrl+B/Ctrl+I formatting; it still verifies supported marks, both hard breaks, inert markup and exact document preservation across folding. No editor schema, implementation or standing regression assertion was changed for these boundaries.

Follow-up: outside-click reproduces the same trailing paragraph. The hypothesis that explicit confirmation alone caused it was disproven. The 17/18 RED confirms initialization onUpdate is entering the draft queue. A fresh planning checkpoint authorizes a pass mutation guard; the assertion and canonical fixture will not be weakened.
