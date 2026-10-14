# Whitespace layout regression

The distinct fresh independent POST FAIL is preserved in post-review-whitespace-fail.json. Its standalone Edge reproduction with shipped CSS shows that 300 spaces or 40 tabs occupy two full-view rows (66px) but the nowrap probe measures 24px, below the available392px, preventing a fold control.

Permanent real-app regression red-whitespace.txt precedes the production repair. It verifies both repeated spaces and tabs, arrow-right classification, exact compact text, a single preview line whose last character remains beyond the clipped edge, expansion and zero graph mutation.

Root cause: CSS white-space:nowrap removes wrapping by also collapsing ordinary whitespace, contrary to full-view pre-wrap. The bounded repair changes only the five own-content compact/probe selectors to white-space:pre, preserving whitespace while forbidding wrapping of the projected first logical row. Existing full view, tree and editor CSS are unchanged. This follows the existing frozen width/first-row requirements and PRE-authorized UI CSS scope; no planning or graph/schema/worker contract changes.

Exact BDD Long single row is foldable maps additionally to the permanent whitespace check. All accepted final-whitespace-* gates must follow the repair; earlier final-repaired-* PASS logs remain historical evidence of the preceding source.
