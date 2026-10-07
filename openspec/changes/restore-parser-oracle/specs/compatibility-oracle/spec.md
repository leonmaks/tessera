# Spec Delta

## ADDED Requirements

### Requirement: Pinned parser reference oracle

The reference side of the Phase 03 parser differential test SHALL be executed by an oracle script at
`deps/graph-parser/script/tessera_parser_oracle.cljs` inside the pinned checkout, invoked through the
pinned-upstream runner with classpath `src` and one base64-encoded `{content, format}` argument. The
oracle SHALL print the pinned parser's AST as JSON in the last line of stdout. The repository SHALL
retain a canonical copy under `tests/fixtures/parity/oracles/`.

> **Status: blocked.** This requirement is not yet met on this host: `deps/graph-parser` cannot be
> executed (native `bb`/Maven ignores the truststore → PKIX under the corporate MITM root), so the
> oracle has not been authored unexecuted. This delta is a planning contract only and is **not** synced
> into the main `compatibility-oracle` spec until it is executable and verified. See `tasks.md`.

#### Scenario: Page references materialize from the pinned AST

- **GIVEN** markdown content containing page links and inline code
- **WHEN** the oracle parses the content with the pinned parser
- **THEN** page-reference nodes appear for the linked pages while code spans produce no page references
- **AND** the candidate extraction over the same content compares equal

#### Scenario: Missing parser oracle fails loudly

- **GIVEN** the pinned checkout exists but the parser oracle script is absent
- **WHEN** the parity test invokes the reference provider
- **THEN** it SHALL fail with an explicit oracle-missing error