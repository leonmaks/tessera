# Tasks

## 1. Fail-first BDD and unit delta (red)

- [x] 1.1 Add `tests/bdd/features/rich-block-editor-core.feature` (tags `@phase-14`,
      `@editor-ui`) with scenarios: an inner list marker stays block content and
      creates no graph block; a code fence stays content and emits no backlink; an
      unknown future node survives a save round-trip opaque; focus/selection
      restores by block ID + logical position after a move. Add matching steps in
      `tests/bdd/steps/`. Verify red: `pnpm test:bdd -- --tags @phase-14`.
- [x] 1.2 Add failing unit tests pinning opaque retention (`tests/unit/rich-opaque.test.ts`)
      and core-codec lossless round-trip (`tests/unit/rich-roundtrip.test.ts`):
      unknown node preserved verbatim through `parseRichDocument`/`richDocumentToString`;
      core corpus (paragraph, heading H1–H6, marks, attachment/image, table, columns,
      details) survives `parse(serialize)` with meaning and identity. Verify red:
      `pnpm exec vitest run tests/unit/rich-opaque.test.ts tests/unit/rich-roundtrip.test.ts`.
- [x] 1.3 Add failing logical-selection contract (`tests/unit/editor-selection-mapping.test.ts`):
      focus/selection restored by block ID and logical plain-text position, never a
      DOM index; a moved block keeps its selection by ID. Verify red:
      `pnpm exec vitest run tests/unit/editor-selection-mapping.test.ts`.

## 2. Codec: opaque retention + lossless round-trip

- [x] 2.1 Modify `packages/domain/src/rich-document.ts` so unknown node kinds are
      preserved opaque (D1) and treated as atomic units by `documentToPlainText` /
      `splitRichDocument` / `mergeRichDocuments` (D2); keep strict validation for
      known core structure (non-doc root, out-of-range heading, columns>24 still reject).
      Update `tests/unit/rich-document-schema.test.ts` and
      `tests/unit/editor-authority.test.ts` "rejects unknown node" to "preserves opaque".
      Verify: `pnpm exec vitest run tests/unit/rich-opaque.test.ts tests/unit/rich-roundtrip.test.ts tests/unit/rich-document-schema.test.ts tests/unit/editor-authority.test.ts`.
- [x] 2.2 Ensure the RPC boundary at `block.content.set` (graph-worker/editor-runtime)
      accepts opaque nodes without changing graph state for malformed *known* nodes.
      Verify: `pnpm exec vitest run tests/unit/editor-runtime.test.ts tests/unit/rich-document-schema.test.ts`.

## 3. Logical selection mapping contract

- [x] 3.1 Formalize and test that editor focus/selection is logically addressed by
      block UUID + plain-text position (D4). Where the editor controller
      (`editor-ui/src/index.ts`) or runtime exposes focus, assert DOM indexes are
      not used as the restoration key. Verify:
      `pnpm exec vitest run tests/unit/editor-selection-mapping.test.ts tests/unit/editor-ui.test.ts`.

## 4. Contracts and verification

- [x] 4.1 Write delta specs: `openspec/specs/editor-ui/spec.md` ADDED requirements
      for opaque persistence, core-codec losslessness and logical selection; and
      `openspec/specs/parser-references/spec.md` ADDED requirement that inner list
      markers and code fences stay block content, never graph blocks. Sync into the
      change's `specs/` delta and validate:
      `pnpm exec openspec validate phase-14-rich-block-editor-core --strict`.
- [x] 4.2 Run the full scoped verify chain: BDD (`@phase-14`), unit/property/parity
      suites, `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate`,
      and `pnpm verify`; record Phase 14 evidence in `docs/VERIFICATION-LEDGER.md`.
      Verify all commands pass before the PRE/POST gate run.
- [x] 4.3 Materialize a fresh read-only PRE review (`evidence/pre-implementation-gate.json`,
      `gateStatus: PASS`), run `pnpm phase:pre`, then produce implementation, run
      POST review (`evidence/post-implementation-gate.json`), `pnpm phase:post`, sync
      delta to main specs, and archive the change.