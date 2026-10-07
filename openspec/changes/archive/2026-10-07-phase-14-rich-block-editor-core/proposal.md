# Proposal: Rich block editor core (J01 contract delta)

## Why

The Phase 07 rich-block-editor change already delivered a TipTap/ProseMirror rich
document model inside each block (`RichDocument` in `@tessera-ts/domain`), the
keyboard contract (Enter / Ctrl+Enter / Shift+Enter), structural editing
(split/merge/indent/outdent) and strict RPC-boundary validation. It also covers
most of the J01 requirement subset from the Journals rich-editor port.

Four J01 contract areas remain gaps against that implementation:

1. **Unknown-node opaque persistence.** `parseRichDocument` validates with
   `z.strictObject` and the phase-07 tests (`rich-document-schema.test.ts`,
   `editor-authority.test.ts`) explicitly `reject an unknown node type`. A future
   editor extension or a newer schema is therefore **dropped**, not preserved.
   The J01 requirement is that an unknown future extension is kept opaque across a
   save and later read, not discarded. This overturns the phase-07 rejection
   behaviour and is an intentional, documented deviation.
2. **Round-trip losslessness of the core codec.** A paragraph text round-trips but
   there is no contract/tests that every supported core type (paragraph, H1–H6,
   marks, lists, links, file/image nodes) survives `parse->serialize` preserving
   meaning and node identity.
3. **Logical selection/focus mapping.** Focus/selection is represented by block
   UUID + plain-text caret offset (`editor-runtime.ts`), but there is no contract
   that restoration is by ID/logical position rather than a DOM index, and no test
   pins it.
4. **Block tree vs inner content is not explicitly disjoint.** Inner list markers
   and code fences inside a block must remain block content and never materialize
   as graph blocks. `parser-references` covers code fences, but there is no
   explicit editor/outliner contract that the block tree and an inner list are
   disjoint.

This change is the narrow honest delta: it does not re-create any Phase 07 rich
content; it formalizes the missing contracts and adds the smallest code/tests to
satisfy them, keeping the graph worker as the sole authority and the renderer
free of graph access.

## What Changes

- **Modified** `packages/domain/src/rich-document.ts` codec:
  - Unknown/future node kinds are preserved **opaque** through
    `parseRichDocument`/`richDocumentToString` instead of being rejected, so a
    save followed by a read retains them verbatim. Opaque content does not
    contribute plain text for search/caret and is ignored by split/merge
    structural logic except as an atomic unit.
  - Canonical core types continue to round-trip losslessly; opaque nodes are the
    only addition beyond the current schema.
- **Modified** `tests/unit/rich-document-schema.test.ts` and
  `tests/unit/editor-authority.test.ts`: the "rejects unknown node" assertions are
  replaced by "preserves unknown node opaque". Malformed core structure (non-doc
  root, out-of-range heading, columns>24) still rejects.
- **Added** `tests/unit/rich-roundtrip.test.ts`: core-codec round-trip/lossless
  corpus covering paragraph, heading, marks, links, bullet/ordered/check lists,
  and file/image nodes; each survives `parse(serialize)` preserving meaning and
  identity.
- **Added** `tests/unit/rich-opaque.test.ts`: unknown future containers survive a
  save round-trip opaque; `documentToPlainText` and split/merge treat them as
  opaque units and do not corrupt or drop them.
- **Added** `tests/unit/editor-selection-mapping.test.ts`: focus/selection
  restoration is by block ID and logical (plain-text) position, not DOM index;
  moving a block does not redirect focus to a wrong DOM location.
- **BDD** `tests/bdd/features/rich-block-editor-core.feature` (tag `@phase-14`):
  scenarios for inner list markers staying block content (not graph blocks), code
  fences producing no block/backlink, opaque unknown-node survival across
  save/restart, and logical-selection restoration.
- **Modified** `docs/specs delta` (in this change): `openspec/specs/editor-ui/spec.md` main spec gains ADDED
  requirements (applied after a successful POST via archive sync) for opaque
  persistence, core-codec losslessness and logical selection mapping.
  `openspec/specs/parser-references/spec.md` gains an ADDED requirement pinning
  that inner list/code markers stay block content, never graph blocks. The delta
  specs live under this change's `specs/` and are synced to main only on archive.

## Capabilities

### New Capabilities

- `editor-ui/rich-opaque`: persistence of unknown future-rich nodes opaque across
  save and read, without loss and without affecting the graph tree or plain-text
  projection of known content.
- `editor-ui/rich-lossless-core`: contract and corpus proving core rich types
  round-trip semantically without loss of meaning or node identity.
- `editor-ui/logical-selection`: contract and tests that editor focus/selection is
  restored by block ID and logical position, not a DOM index.

### Modified Capabilities

- `domain/rich-document` codec: unknown nodes change from `reject` to
  `preserve opaque` at the RPC boundary; known types remain strictly validated.
- `editor-ui` (existing keyboard/structural behaviour): unchanged in what it
  already does; the delta only adds the missing contracts/tests.

## Impact

- **Packages**: `packages/domain` (codec), `packages/editor-ui` (logical selection
  mapping), tests. `outliner`/`graph-worker` are unchanged functionally; only the
  validation boundary at `block.content.set` accepts opaque nodes now.
- **Compatibility**: this is an intentional compatibility deviation from the
  phase-07 strict rejection, recorded as a decision (see design.md) because the
  J01 requirement explicitly demands opaque retention. Core types remain
  lossless; only unknown nodes change behaviour.
- **Persistence/migration**: none required. Opaque nodes are new content; existing
  canonical documents are unaffected. No schema migration.
- **Upstream evidence/parity**: non-executable — no runnable pinned upstream
  adapter for editor-ui rich blocks; parity stays restricted to the plain-text
  subset as already recorded (D6 in the archived phase-07 change).

## Exit

- `rich-roundtrip` and `rich-opaque` unit suites green;
- `editor-selection-mapping` contract green;
- `rich-block-editor-core` BDD scenarios green;
- `pnpm test:parity`, `pnpm check:boundaries`, `pnpm check:specs`,
  `pnpm exec openspec validate phase-14-rich-block-editor-core --strict`, and
  `pnpm verify` pass.