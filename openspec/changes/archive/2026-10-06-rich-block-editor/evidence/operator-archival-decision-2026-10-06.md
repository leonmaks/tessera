# Operator archival decision — rich-block-editor — 2026-10-06

## Decision

The repository operator explicitly approved archiving the `rich-block-editor` change — the actual
implementation of Phase 07 (React editor/UI) — and then switching handoff to the `complete-roadmap-features`
change as the active carrier for phase 08. Quoted verbatim from the operator's instruction:

> Archive phase 07. Затем подготовь handoff к фазе 08.

The operator selected, via the follow-up question, the handoff depth:

> Архив + использовать complete-roadmap-features

## What was done

- Phase 07 `rich-block-editor` implementation: canonical ProseMirror-style `rich-document`, zod
  validation at the RPC boundary, plain-text migration + rollback, keymap Enter/Ctrl+Enter/Shift+Enter,
  `block.content.set` semantic command, styles/headings/columns/tables/details/attachments/indent+align,
  TipTap-3 UI with read-only render and block maximize.
- All 19 tasks in `tasks.md` were marked `- [x]` and every verifier command passed (typecheck,
  boundaries, specs, phase-gate, focused unit tests, build:web). Machine `pnpm phase:post` reported
  `GATE_STATUS: PASS` with `archiveAllowed: true` in the POST evidence.
- Change moved to `openspec/changes/archive/2026-10-06-rich-block-editor/`.
- Control record `docs/phase-control/CURRENT_PHASE.md` flipped to `PHASE_STATUS: HANDOFF_REQUIRED`,
  `ACTIVE_CHANGE: complete-roadmap-features`, `ACTIVE_PHASE: 08`, `NEXT_PHASE_ALLOWED: false`,
  `ARCHIVE_ALLOWED: false`.

## Scope of this archive

- Applies to the `rich-block-editor` change only (Phase 07).
- Unlike the earlier `phase-quality-gates` / `harden-phase-gates` archives, this is **not an operator
  exception**: the machine `phase:pre` and `phase:post` both passed `GATE_STATUS: PASS` under the
  single-model (DeepSeek tier 3) review policy with honest identity and non-empty fingerprinted
  artifacts. The archive reflects a genuine green POST, not a bypass.
- The pre-existing Phase 03 parser-oracle environment blocker (`UPSTREAM_PARSER_ORACLE_MISSING` in
  `tests/parity/parser-references.test.ts`) is documented in the POST postconditions and is orthogonal
  to Phase 07.

## Follow-through

- Phase 08 (Import/export and assets) does not start automatically. The control record stays
  `HANDOFF_REQUIRED` until the `complete-roadmap-features` change obtains a phase-specific PRE PASS
  and its own frozen baseline. Model policy for phase 08: implementation DeepSeek tier 3, test/fix
  Qwen tier 2, review DeepSeek tier 3.