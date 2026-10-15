# New BDD harness repairs after first full execution

The actual first aggregate is FAIL:87 scenarios/68passed/19failed,504steps. Preserve ui-full-bdd-first.log and ui-bdd-bindings-before-fixes.ts. Original feature bytes and all Then assertions are unchanged.

15 failures are Cucumber invocation errors: regex placeholders capture1/2 values but rest-argument handlers expose JavaScript length0. New explicit0/1/2-parameter wrappers invoke the same concrete Given/When/Then functions and forbid unsupported arity. These were bound in dry-run, but that was never behavioral acceptance.

PJ58 Given says a last good project journal is open. The driver awaited only the shell topbar; it could install malformed-response interception before the first journal query completed, leaving no last-good frame. Add actual visibility assertion for the seeded event before interception. Keep malformed reply and all last-good/read-only assertions.

PJ53 Given says an initialized DB graph with existing user pages, then tests worker restart/read identity and unchanged facts. Its fixture created a page in the same live session and accidentally compared transient canUndo across restart. Existing runtime history is session-local; durable undo is an explicit non-goal, not a new product decision. Prepare the existing persisted page and reopen once inside Given, then take the original whole-snapshot assertion baseline. The tested When still performs a separate worker restart, and every UUID/fact/revision/identity and even history-flag assertion remains exact. Do not implement persistent history or modify frozen runtime to satisfy this harness accident.

Fresh read-only fixture review requested before accepting these repairs. New production fixes for PJ39/PJ48 remain under current UI PRE after root-cause; no previous-phase source edits, fixture weakening or timeout changes are authorized.
