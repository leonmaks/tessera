# Extended PRE review: PASS

Reviewer context: `/root/rich_reference_pre`, distinct fresh read-only review. Honest model identity: GPT-6 (Codex, frontier model family; exact serving identifier unavailable). No implementation, tests, plans, control, original reports, baseline or user-profile files were edited by this reviewer. Only unique review evidence/snapshots and the active PRE report were written.

This checkpoint authorizes the necessary reference invariant repair before its production implementation. It is not retroactive authorization of the already implemented RP01-RP06 UI work, which has its own preserved PRE521 and actual PRE PASS. The original PRE, planning package and transition log remain immutable in `reference-checkpoint`.

## Scope and decision

The current outliner derives `:references/semantic-json` from flattened `node.content`; that loses code marks and rich hyperlink targets. The additive parser-references delta correctly repairs the mandatory code-exclusion invariant without changing public parser grammar. The explicit Phase02/03 exception is limited to the reference-attribute call and semanticReferences helper in `packages/outliner/src/index.ts`, with the new dedicated reference regression test, RP07 BDD wrapper and allowed additions to the existing new article property file. Original approved UI scope remains governed by the original PRE and existing exact-path restrictions. No history, order, mutation protocol, graph authority, persistence schema, migration or backfill changes are approved.

An iterative walk of standard document content, with code marks/blocks excluded and structural/protected/link boundaries flushing text runs, is adequate. Adjacent ordinary marked text remains joined to preserve genuine references across formatting. Hard breaks stay newline characters within a run, preserving the existing semantic parser's fence recognition. Every parser result block and child must be collected in rich runs. Code exclusion must take precedence over a co-occurring link mark. Validated rich link URLs become semantic link nodes while labels stay literal. Legacy content without a document retains its exact existing first-block parser branch. Opaque custom attributes/private payloads must not be interpreted as document content.

RP07 requires genuine RED before core implementation, then permanent inline-code, code-block and literal-fence exclusion; genuine references across formatting, lists and tables; literal link labels; protected and structural boundaries; deterministic deduplication; unchanged identity, projection, children, atomicity and undo. The original RP01-RP06 browser checks remain unchanged. Full verify/parity and UI acceptance must be repeated after this repair; passing PRE does not establish completion.

## Independently checked evidence

All 467 inherited read-only hashes, all 13 original baseline copies, all 10 reference-checkpoint copies, the additional clean outliner baseline, original PRE521 artifacts and prior POST466 artifacts match. Original PRE changed planning paths resolve through immutable checkpoint copies; prior POST approved live-source exceptions resolve through original baseline copies. Git base and pinned reference checkout remain unchanged. Outliner remains byte-identical to its clean baseline, and the new reference unit test is absent at review time. Mutable control/tasks/apply-progress/reference-status are captured as administrative snapshots, with source progress explicitly historical rather than treated as final acceptance.

Independent commands passed: safe phase audit, architecture boundaries, correct CRLF-aware/long-path Git whitespace check, and strict OpenSpec validation (52/52). Their exact commands, statuses and logs are recorded in `reference-pre-checks.json`. No transition PRE/POST gate, app/profile action, commit, archive or restart was run by this reviewer.

No blocking findings. Run actual `pnpm phase:pre`, record the dedicated reference RED, then implement only the approved repair. Fresh POST and all exit checks remain required. Archive and next phase remain disabled.
