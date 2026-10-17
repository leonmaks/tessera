## Context
Bounded Phase07 continuation explicitly requested by the operator, after the journal-height machine POST PASS. Prior dirty work is preserved by fingerprints; only style.css is writable production scope.

## Goals / Non-Goals
Apply exactly the requested root fallback order. Preserve all component-specific sizes, rich formatting, code fonts and journal presentation logic. No font download or dependency.

## Decisions
Edit the existing :root font-family once; controls already inherit font. CSS-only, no transaction/mutation sequence, no stale/retry or graph authority change. Unavailable fonts use the next browser-supported family.

## Verification
BDD scenarios in delta spec before code. Before/after browser computed-style inspection provides red/green evidence using actual stylesheet and representative inherited content/controls. This reversible one-declaration change needs no new unit/property test (higher-priority instruction prohibits implementation-mirroring tests for low-impact changes). Existing basic-journal-blocks browser scenarios cover font-sensitive measurements, edit/read transitions and resize; run them with retries=0. Run pnpm verify, pnpm test:parity, strict OpenSpec validation, build:desktop, preservation audit and independent PRE/POST.

## Risks / Trade-offs
System font metrics differ by platform; existing wrapping/overflow browser checks must remain green. Preserve any explicitly formatted font.

## Migration Plan
No schema change. Revert the root declaration to roll back. No commit, archive or next phase authorization.
