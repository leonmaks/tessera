# Accepted section-selection contract versus historical typography coupling — PRE R4

The optional old BDD smoke reached RTY07 after the immediate popup-state repair. Its typography step additionally asserts that Вставить секцию is disabled for a reversed selection within one ordinary paragraph. This conflicts with the existing accepted product contract, not with this menu implementation.

Evidence:
- openspec/specs/editor-ui/spec.md:2191 explicitly enables section insertion for a live text selection in a supported paragraph/heading.
- RES20-01 in the same main spec requires moving selected fragments into the section body with formatting intact.
- openspec/changes/archive/2026-11-08-fix-rich-section-insertion-target/proposal.md explicitly replaced rejection of selected text with live selection insertion; its post-implementation-gate.json records PASS.
- The unchanged RES20-01 browser regression passes in functional-complete.log. All53 original labelled handlers remain unchanged.

Explicit decision: preserve the already accepted live-selection behavior. Authorize exactly one availability expectation in tests/bdd/steps/rich-typography.steps.ts to assert enabled instead of disabled. This corrects an obsolete unrelated coupling; it does not change production functionality, public semantics, a parity expected value, fixture, seed or budget. Preserve the original reversed-selection, single-revision and editor-focus expectations. Reach the original editor-focus endpoint with explicit keyboard Escape steps through the newly grouped menu after Tab.

No new production paths or behaviors are authorized. Scope-r3.json remains the exact path inventory. A fresh PRE R4 must approve this bounded test correction before editing that expectation. Performance remains FAIL and archive remains disabled regardless of this repair.
