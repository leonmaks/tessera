# Proposal

## Why

The open finding `TESSERA-INTERIOR-EDIT-LINEBREAK` (`docs/VERIFICATION-LEDGER.md` open-findings table):
editing at a proven interior caret inside a committed block introduces an extra structural line break in
the persisted block content. Executed evidence, re-confirmed live on `901be5f` (caret offset proven by
polling `document.getSelection()`): starting from persisted `"Hello world\nagain\n"`, six arrow keys to
offset 6 plus an unmodified `Delete` persist `"Hello \norld\nagain\n"` — the `w` is gone **and** a newline
appeared at the edit position; typing text at the same caret produces the same artifact. The active
`editor-ui` clause "ordinary Backspace and Delete within text SHALL edit characters normally" holds only
at the editor-controller layer (`tests/unit/editor-keymap.test.ts`, 6 passed) and is violated on the
shipped TipTap surface. The operator decision of 2026-10-07 recorded the finding without repair and
required exactly this follow-up product change.

## What Changes

- Interior block-text editing becomes character-exact on the shipped surface: `Backspace`, `Delete` and
  plain insertion at an interior caret persist content whose plain-text form equals the original with
  exactly the intended character(s) added/removed — no extra line breaks, no gained or lost structural
  nodes at the edit position.
- The intra-block line representation gains a stable round-trip: activating a committed block seeds the
  editor from the canonical `:block/content/document`; committing and re-activating the same unchanged
  block SHALL NOT alter its persisted content (today plain-text re-materialization and the canonical
  document disagree about where a `\n` came from — see design D1/D2 for the confirmed mechanism).
- Permanent regression fixtures: a shipped-surface Playwright scenario asserting byte-exact persisted
  content for the recorded edit sequence, a domain round-trip/edit invariant suite (fast-check), and a
  BDD scenario for the observable behavior.
- `tests/desktop/cross-shell.spec.ts` tightens its interior-edit assertions from the degradation-tolerant
  form (`toContain('orld')` / `not.toContain('world')`, which accept both shapes) to the byte-exact
  expected content once fixed.
- The ledger closes `TESSERA-INTERIOR-EDIT-LINEBREAK` as repaired with executed evidence; the deviation
  registry entry `TESSERA-RICH-BLOCK-KEYBOARD` is untouched — this change does not move any keyboard
  contract.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `editor-ui`: `Local editor persists actual text and structure` gains two persistence-level scenarios —
  interior edits never add structure (byte-exact persisted content after one-character edits at a proven
  interior caret) and intra-block lines survive commit/reopen round-trips unchanged. The existing
  `Keyboard editing` scenario is carried verbatim; no keyboard contract changes.

## Impact

- **Compatibility level:** L5 (rich-block editor surface). No upstream evidence is required or claimed:
  intra-block `Enter` lines are the registered product deviation `TESSERA-RICH-BLOCK-KEYBOARD`, so no
  pinned-upstream oracle exists for this behavior; verification is candidate-side only (TDD/property/
  Playwright/BDD). The L5 row keeps `compatible: false` / `evidence: test-double` and names the same two
  deviations — closing this finding creates no parity evidence.
- **Code:** `packages/domain/src/rich-document.ts` (round-trip pair `documentToPlainText` /
  `plainTextToDocument`) and `packages/editor-ui` (TipTap mounting/break handling) are the expected fix
  sites; `apps/web/src/main.tsx` only if the activation seeding is implicated; `packages/outliner` and
  `packages/graph-worker` stay untouched unless root-cause evidence in task 2 forces an explicit design
  amendment. Dependency direction preserved: domain imports no React/TipTap/Electron/SQLite.
- **Persistence/rollback:** no schema change; stored documents remain `richDocumentSchema`-valid and
  derived `:outliner/content` continues to equal `documentToPlainText(document)` (unchanged invariant of
  `updateBlockDocument`). Content already persisted in degraded shape by the defect is deliberately NOT
  rewritten — after the fix such line breaks are indistinguishable from intentional ones — and this is
  stated rather than silently repaired. Rollback is a plain revert: no migration to unwind.
- **Control record:** this is a product carrier. Before any `packages/**`/`apps/**` edit, section 0 hands
  the control record over to this change and a fresh PRE review passes; while it was being drafted the
  end-of-roadmap terminal gate FAIL remains the truthful state.
