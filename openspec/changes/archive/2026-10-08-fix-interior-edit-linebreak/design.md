# Design

## Context

See `proposal.md` — Why, for the executed defect evidence (re-confirmed live on `901be5f`). The state
below was inspected on `901be5f` and constrains the approach.

Verified mechanism facts:

1. **Persistence invariant.** `updateBlockDocument` (`packages/outliner/src/index.ts:94`) stores the
   canonical JSON under `node.document` and re-derives `node.content = documentToPlainText(normalized)`
   on every `block.content.set` (`packages/graph-worker/src/editor-runtime.ts:88`). The worker is the
   sole writer; the UI commits through the semantic command only. This layer performs no caret- or
   edit-aware transformation — whatever document arrives becomes the stored truth plus its derived text.
2. **Plain-text projection is type-lossy.** `documentToPlainText`
   (`packages/domain/src/rich-document.ts:131`) renders BOTH paragraph boundaries (`.join("\n")`, empty
   parts filtered) and `hardBreak` inline nodes (`renderInline` → `"\n"`, `:153`) as the same `"\n"`.
   Its inverse `plainTextToDocument` (`:366`) always rebuilds ONE paragraph with `hardBreak` separators.
   Two different documents share one plain-text form; the pair is not a round-trip pair.
3. **Seeding fallback.** The editor snapshot carries each block's canonical document
   (`packages/outliner/src/index.ts:197`; optional field in `editor-protocol.ts:31`), and `RichBlock`
   seeds TipTap with `(block as Block & { document?: unknown }).document ?? plainTextToDocument(block.content)`
   (`apps/web/src/main.tsx:215`). Which branch actually runs in the shipped app is NOT yet evidenced —
   the cast suggests the field may be absent on the client side — and the defect reproduces through this
   seeding path. Related: `RichBlock` is mounted with `key={block.uuid + ':' + block.content}`
   (`apps/web/src/main.tsx:236`), so any commit whose derived text changes forces a full editor remount
   that re-seeds from `initial` — this is how a persisted representation choice becomes the live editor
   structure between commits, so D1 must capture the re-seed across passes, not just the first seed.
4. **Editor keymap.** `RichBlockEditor` (`packages/editor-ui/src/rich-block-editor.tsx`) mounts TipTap v3
   StarterKit unchanged plus a Ctrl+Enter handler; the component doc-comment states plain Enter adds a
   paragraph line and Shift+Enter a hard break — i.e. both intra-line representations can be produced by
   the shipped editor depending on path.
5. **Executed shape.** The first commit of `Hello world` + one `Enter` + `again` persisted
   `"Hello world\nagain\n"`. A multi-paragraph document `[p("Hello world"), p("again")]` cannot derive a
   trailing `"\n"` through the filter-join of fact 2 — so the executed canonical document after that
   commit was NOT that shape. Which shape it was (trailing `hardBreak`, extra paragraph, or a seeding
   rebuild in between) must be captured as executed evidence, not assumed.

## Goals / Non-Goals

**Goals:**

- Character-level interior edits: one-character edits at a DOM-proven caret change persisted content
  exactly by that character (specs scenarios), deterministically, in both shells.
- One canonical representation for intra-block lines with a lossless text↔document behavior for
  plain-text-only blocks (D2), enforced by executable invariants.
- Root cause pinned by executed evidence BEFORE the production edit (D1), with the fix at the violating
  layer.

**Non-Goals:**

- No keyboard-contract change: `TESSERA-RICH-BLOCK-KEYBOARD` stays exactly as registered; Tab/Shift+Tab,
  start-of-block Backspace, Ctrl+Enter commit semantics are untouched.
- No rewrite of already-persisted degraded content (post-fix, such breaks are indistinguishable from
  intentional ones); the policy is documented, not silently applied.
- No protocol change: `block.content.set` stays `{uuid, document}`; outliner/graph-worker transaction
  code stays untouched unless root-cause evidence forces a design amendment (stop condition below).
- No upstream parity claims: L5 keeps `compatible: false` / `evidence: test-double`; there is no pinned
  oracle for a product-deviation keyboard contract.

## Decisions

### D1 — Evidence-first root-cause localization, fix follows the violating layer

An instrumented reproduction (throwaway, outside `tests/**`) captures, per step: (a) which seeding
branch ran at activation (canonical `document` present vs `plainTextToDocument` fallback); (b)
`editor.getJSON()` captured at commit time; (c) the snapshot's `block.document` + `content` before and
after the commit. If the artifact exists already in (b), the producer is client-side (seeding/keymap);
if only in (c), server-side. Alternatives considered: fixing straight in `rich-document.ts` on the
strength of the lossy-projection theory — rejected because the projection being lossy is proven, but
which path consumes it destructively is not, and AGENTS.md forbids patching symptoms over root causes.
The discrimination transcript is archived as change evidence and decides among the candidate fixes below.

### D2 — Canonical intra-block representation: one paragraph, `hardBreak` separators

Target invariant (executable): for plain-text-only documents,
`plainTextToDocument(documentToPlainText(doc))` deep-equals `doc`, and derived content survives
commit→reload→commit byte-for-byte. Rationale: `hardBreak`-in-one-paragraph is already the ONLY shape the
migration/legacy path produces (`plainTextToDocument` in insert/migrate paths,
`packages/outliner/src/index.ts:90,106`) and the only shape making the plain-text caret offset model —
which `:outliner/content` exists to serve (caret offsets, search) — total and injective. Alternative
considered: keep multi-paragraph intra-block lines and repair selection mapping instead — rejected
because the ambiguity of fact 2 would persist for every consumer that ever rebuilds from plain text
(legacy migration, the seeding fallback itself, any future importer), i.e. the defect class would remain
reachable. If D1 shows the producer is a TipTap keymap/selection behavior rather than representation
mismatch, the keymap is fixed to keep producing the D2 shape; either way the acceptance shape is D2.

### D3 — Fix boundary and authority

Production edits are bounded to `packages/editor-ui` (keymap/extension wiring — TipTap knowledge lives
here, not in domain), `packages/domain` (pure helpers/validation in the D2 pair) and, if D1 implicates
it, the seeding glue in `apps/web/src/main.tsx` (branch selection only). `packages/outliner` and
`packages/graph-worker` stay untouched: the single-authority invariant stands — UI drafts are view
state, persistence enters only through one `block.content.set` per commit, one `operationId`, one
monotonic revision bump (unchanged transaction sequence). Dependency direction preserved: domain imports
no React/TipTap/Electron/SQLite. Failure semantics untouched: stale-revision rejection and failed-save
draft retention (`Failed saves remain visible and recoverable`) keep their current tested behavior; a
rejected commit still retains the draft. Bounding detail for fact 3: changing the remount `key`
expression itself is NOT branch-selection glue; if remediation ever reaches it, that exceeds this
boundary and requires a design amendment plus a fresh PRE rather than an in-flight widening.

### D4 — Acceptance at byte level, drivers upgraded, nothing shaped to pass

The Playwright scenario asserts the exact persisted strings (not substrings): lines
`["Hello orld","again"]` after interior `Delete`, analogous for `Backspace`/insertion, byte equality for
the round-trip scenario. `tests/desktop/cross-shell.spec.ts` currently tolerates the degraded shape
(`toContain('orld') && not.toContain('world')` passes on both shapes); after green it SHALL assert the
byte-exact expected content, so the regression cannot silently return through the comparison driver.
Expected strings are pinned from executed post-fix output recorded in the evidence file, never guessed
ahead of a green run.

## Risks / Trade-offs

- [Changing Enter behavior could regress list/heading contexts] → the shipped surface creates only
  paragraphs today (verified controls); the new fixtures pin Enter-inside-block and the full e2e/desktop
  suites guard neighbors; any discovered context-dependence stops for a design amendment rather than an
  ad-hoc widening.
- [Byte-exact assertions couple tests to serialization conventions (trailing `\n`)] → assertions compare
  lines plus the same derived string consumers use, pinned from executed evidence; the ledger records the
  exact strings.
- [Consumers assuming multi-paragraph intra-block representation] → searched surface: content derivation,
  search and caret offsets consume plain text (representation-agnostic); Markdown/HTML export handle both
  node shapes; the full unit/e2e/bdd suites run unchanged as the backstop.
- [Root cause turns out to sit in outliner/graph-worker] → stop condition: production edits there are
  outside D3; the change pauses with the finding recorded and either an explicit design amendment + fresh
  PRE or an operator decision, exactly as the predecessor change's stop rule worked.

## Migration Plan

No deployment steps, no schema migration, no data rewrite: stored documents stay
`richDocumentSchema`-valid and new commits continue satisfying
`content === documentToPlainText(document)`. Rollback is a plain revert of the implementation commits;
planning artifacts and closed ledger entries remain truthful history. Pre-existing degraded content
stays as-is by decision (Non-Goals), stated in the ledger when the finding closes.

## Open Questions

- Whether `Shift+Enter` remains exposed as a distinct input after Enter is normalized (observationally
  it would produce the same `hardBreak`); decided at fixture time — it cannot change the specs, the
  approach or the task breakdown.
