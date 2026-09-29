# Spec Delta

## ADDED Requirements

### Requirement: Pinned DB observables oracle

The reference side of the Phase 04 differential tests SHALL be executed by an oracle script at `deps/db/script/tessera_phase04_oracle.cljs` inside the pinned checkout, invoked through the pinned-upstream runner with classpath `test:script`. The oracle SHALL perform the fixture operations against the pinned DB graph environment and print exactly one JSON object as the last line of stdout with boolean keys `typedNumber`, `taskTag`, `taskStatus`, `journalCanonical` and `cycleRejected`. The repository SHALL retain a canonical copy under `tests/fixtures/parity/oracles/` so provisioning can restore the checkout file.

#### Scenario: Oracle snapshot matches candidate observations

- **GIVEN** the phase04 fixture (`date` 2026-09-20, number property `rating` with value 5, task status `Doing`)
- **WHEN** both the TypeScript candidate worker and the pinned oracle observe the same operations
- **THEN** the oracle reports whether the pinned graph preserves the typed number on read-back, marks the task with its observable classification and equal status, resolves two display variants of the same date to one canonical journal, and rejects a class cycle
- **AND** the normalized snapshots compare equal when behaviors match

#### Scenario: Missing oracle fails loudly

- **GIVEN** the pinned checkout exists but the oracle script is absent
- **WHEN** the parity test invokes the reference provider
- **THEN** it SHALL fail with an explicit oracle-missing error instead of reporting equality or silently skipping

### Requirement: Pinned parser reference oracle

The reference side of the Phase 03 parser differential test SHALL be executed by an oracle script at `deps/graph-parser/script/tessera_parser_oracle.cljs` inside the pinned checkout, invoked through the pinned-upstream runner with classpath `src` and one base64-encoded `{content, format}` argument. The oracle SHALL print the pinned parser's AST as JSON in the last line of stdout. The repository SHALL retain a canonical copy under `tests/fixtures/parity/oracles/`.

#### Scenario: Page references materialize from the pinned AST

- **GIVEN** markdown content containing page links and inline code
- **WHEN** the oracle parses the content with the pinned parser
- **THEN** page-reference nodes appear for the linked pages while code spans produce no page references
- **AND** the candidate extraction over the same content compares equal

#### Scenario: Missing parser oracle fails loudly

- **GIVEN** the pinned checkout exists but the parser oracle script is absent
- **WHEN** the parity test invokes the reference provider
- **THEN** it SHALL fail with an explicit oracle-missing error
