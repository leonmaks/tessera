# Projection-bound atomicity repair

RBT15's existing validate-before-dispatch contract and worker atomicity exposed an earlier integration defect: the public editor snapshot limits projected text to 200000 characters, whereas document commands validate their rich schema without validating that projection. Outliner committed the document before reply snapshot validation failed. The next snapshot then also failed. This is a boundary-validation defect, not a reason to increase the protocol limit.

The initial atomic RED proves revision advanced from3 to4 after rejection. The expanded RED records insert incorrectly resolving, set/settle committing before rejection, and oversized HTML changing the local draft:4FAIL/8PASS. An independent supplemental PRE approved the narrow repair under existing D5/D7, task6.2 and RBT15, using only already approved files.

The shared domain assertion reuses the existing snapshot content schema and checks the complete document's derived plain text only when a validated table is present. The worker invokes it before insert/set/settle writes. Article and table clipboard handlers invoke it before dispatch. Saved legacy content is not rewritten and non-table behavior is unchanged. Ordinary rejected typing saves retain their existing recoverable-draft behavior.

Permanent tests cover each authoritative command, zero revision/publication, unchanged readable snapshot, rejected HTML and TSV drafts, exactly200000 accepted characters, and surrounding text contributing to the same bound. table-projection-final-focused.txt records19PASS. logical-clipboard-bounds-red/green additionally document checking logical colspan/rowspan geometry before HTML dispatch. No test expectations, seeds, upstream pin or performance budgets were weakened.
