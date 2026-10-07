# Design: Rich block editor core (J01 contract delta)

## Context

See proposal.md. The Phase 07 rich-block-editor change built a TipTap/ProseMirror
`RichDocument` model in `packages/domain/src/rich-document.ts` with strict zod
validation (`z.strictObject`), an editor keyboard contract, and structural
outliner commands. The four J01 gaps are: opaque unknown-node retention,
core-codec lossless round-trip contract, logical (ID + position) selection/focus
mapping, and an explicit block-tree/inner-content separation contract.

## Goals / Non-Goals

**Goals:**
- Unknown future rich nodes survive save->read opaque, never dropped.
- Every supported core type round-trips through the codec semantically lossless.
- Focus/selection restoration is contractually by block ID + logical position.
- Explicit contract that inner list markers and code fences are block content,
  never graph blocks.
- Keep the graph worker the sole authority; renderer stays free of graph access.

**Non-Goals:**
- No new editor UI, toolbar, or formatting commands (those are J06/R2-scope).
- No durable history / restart Undo (that is J02-scope, not this change).
- No comments/track-changes ranges (J07-scope).
- No new rich node types beyond opaque retention of unknown ones.
- No schema migration; existing canonical documents are unchanged.

## Decisions

### D1: Unknown nodes are preserved opaque, not rejected
**Decision:** `parseRichDocument` accepts a narrow set of *opaque* container/inline
nodes whose `type` is not in the known enum, retained as the raw node without
validation of their inner shape. `richDocumentToString` emits them verbatim, so a
save then read round-trips them exactly. Known core types keep strict validation.
Malformed core structure (non-`doc` root, out-of-range heading, columns>24,
invalid known-node shape) still rejects.
**Rationale:** The J01 requirement explicitly requires opaque retention of future
extensions. Phase-07 strictly rejected them (design D3), which conflicts; this
change intentionally overturns that and is recorded as a compatibility deviation.
**Alternative:** Keep rejecting (would fail the requirement; not acceptable).

### D2: Opaque nodes are atomic units for plain-text and structural ops
**Decision:** An opaque node contributes no plain text to
`documentToPlainText` (so it neither creates searchable text nor moves caret
offsets of known content), is preserved as a single atomic unit by
`splitRichDocument` (goes wholly to one side), and is not dropped by
`mergeRichDocuments`. This mirrors the existing treatment of table/columns/details
as structural atomic nodes.
**Rationale:** Caret offsets and `:outliner/content` derive plain text only from
known content; opaque future nodes are not yet semantically interpretable.
**Alternative:** Render opaque as inert label text — rejected: would pollute
search/caret and could move known-text offsets.

### D3: Round-trip losslessness is a tested contract for core types
**Decision:** Add `tests/unit/rich-roundtrip.test.ts` asserting for a corpus of
core documents (paragraph; heading H1–H6; bold/italic/strike/highlight/color
marks; bullet/ordered/check list nodes; file/image nodes) that
`parseRichDocument(JSON.parse(richDocumentToString(doc)))` is deeply equal in
meaning and node identity to the input.
**Rationale:** Proves the codec is a lossless identity for every supported core
type and prevents regressions; satisfies REQ-J01-03.
**Note:** Current schema has no list node kinds; if lists are absent, the corpus
covers the kinds that exist (paragraph/heading/marks/links-tracks-as-text/
attachment/image/table/details/columns). The contract is about the *supported*
set, explicitly.
**Alternative:** Ad-hoc tests only — rejected; the contract must be a permanent
regression guard.

### D4: Focus/selection is logical (ID + position), never DOM-index
**Decision:** Add `tests/unit/editor-selection-mapping.test.ts` and an
`editor-ui` spec requirement: focus/selection restoration is addressed by block
UUID and a logical plain-text position; a DOM index is never used as the
restoration key. Moving a block preserves focus identity (the same block keeps the
selection), and an inline-node-relative position maps to the logical text offset.
`editor-runtime.ts` already carries `focus = { block, offset }` by UUID; this
formalizes it.
**Rationale:** REQ-J01-04 requires logical, DOM-independent mapping.
**Alternative:** DOM-index restore — rejected: fragile to reflow, violates the
requirement.

### D5: Block tree and inner content are explicitly disjoint
**Decision:** Add an `editor-ui` and `parser-references` spec requirement: inner
list markers and code fences are block *content* and never materialize as graph
blocks or backlink references. This refines the existing
`parser-references` code-fence rule and states the editor-level separation.
Add a BDD scenario asserting a block containing an inner list/code fence does not
create separate graph blocks and does not emit references from inside a fence.
**Rationale:** REQ-J01-01; prevents inner Markdown syntax from leaking into the
outliner tree or reference index.
**Alternative:** None; requirement is explicit.

### D6: No new dependency; boundary stays at `block.content.set`
**Decision:** All opaque/round-trip/selection work lives in `packages/domain`
(codec) and tests; `outliner`/`graph-worker` validation accepts opaque nodes but
otherwise unchanged. The RPC boundary at `block.content.set` remains the sole
gate, and the graph worker remains the only authority.
**Rationale:** Minimal blast radius, honouring architecture guardrails (no UI
raw writes; authority in worker).

## Risks / Trade-offs

- [Overturning phase-07 rejection] → recorded as explicit compatibility deviation
  (D1); core types stay strict; only unknown nodes become opaque.
- [Opaque nodes grow unbounded] → keep the existing document size limit
  (max 10 000 content entries) and treat opaque as content entries, so the zod
  bound still applies.
- [Unknown opaque may be malformed] → by design we do not validate opaque inner
  shape; future schema migration must handle them. This is the intent of opaque.
- [Round-trip corpus drifts from schema] → the corpus enumerates the *currently
  supported* types; if a type is added it must be added to the corpus.

## Migration Plan

No migration. Existing canonical documents are all known-node documents under the
current schema and parse unchanged. Opaque tolerance only widens acceptance; it
does not rewrite stored data. Plain-text projection for existing documents is
bit-identical.