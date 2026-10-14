# Planning evidence: individual block content folding

Дата: 2026-10-12. Тип: read-only repository analysis and explicit product decision; **не** PRE/POST review и **не** runtime acceptance evidence.

## Product decision

Последняя инструкция пользователя: «Пока останавливаемся на сворачивании / разворачивании индивидуально блока. Сворачивание дерева не трогаем». Она отменяет предыдущую идею скрывать детей кнопкой собственного содержимого. Короткий родитель с детьми не получает новую кнопку справа, если его собственная строка помещается; левое дерево сохраняется.

## Repository and source mapping

- HEAD: `21392bc4afdf76e237a80559f5a8f0eca04334ec`; inspected working tree already contains unrelated dependency/skill changes. Those are neither adopted nor modified here.
- Roadmap: `docs/IMPLEMENTATION-ROADMAP.md`, Phase 07 (React editor/UI) and Phase 14 (rich block content). Existing archived phases are dependencies, not authorization to reopen them.
- Scope/controls: `AGENTS.md`, `docs/PHASE-QUALITY-GATES.md`, `docs/workflow-models.md`, `docs/phase-control/CURRENT_PHASE.md`. Active change remains `update-compatible-dependencies`, CONTROL/PLANNING; this proposal is not a phase transition.
- Existing tree filtering: `apps/web/src/journal-views.ts`, `treeUnder`; local `collapsed`, `.fold`, `.child-count` and ancestor reveal in `apps/web/src/main.tsx`. These retain current semantics.
- Rich surfaces and activation: `apps/web/src/main.tsx`, `RichBlock`; `apps/web/src/rich-readonly-view.tsx`; `packages/editor-ui/src/rich-block-editor.tsx`. Only active editing mounts the editor; read-only focus activates a pass.
- Session: `apps/web/src/session.ts`, v1 strict pure codec; `main.tsx` capture/restore/local persistence. Individual folding needs its own optional UUID preference field.
- Existing tests: `tests/unit/editor-ui.test.ts`, `tests/unit/rich-readonly-view.test.tsx`, `tests/unit/session-codec.test.ts`, `tests/property/session-zoom-invariants.test.ts`, `tests/e2e/working-editor.spec.ts`, `tests/e2e/editor-menu.spec.ts`, `tests/e2e/block-structure-keys.spec.ts`.
- Relevant contracts: `openspec/specs/editor-ui/spec.md`, `render-subscriptions/spec.md`, `outliner/spec.md`, `parser-references/spec.md`, `compatibility-oracle/spec.md`. Own content is distinct from graph descendants; render resources remain revision-aware.

## Upstream and qualification

Pinned Logseq: `upstream/baseline.json`, `be800f171172c259d4dd942346e4d247a0783738`, master, PINNED. No repinning, copied implementation or transliteration.

Existing recorded evidence in `docs/source-map.md` and `docs/VERIFICATION-LEDGER.md`: upstream outliner `collapse-expand-blocks-op` asserts graph writes of `:block/collapsed?`; Tessera explicitly chooses local tree folding (`TESSERA-LOCAL-COLLAPSE`). That upstream behavior does not establish a one-row preview for the independent rich-block product model. `tests/parity/editor-ui.test.ts` / `tests/fixtures/parity/editor/enter-split.scenario.json` uses a declared test double and `compatible: false`; there is no runnable pinned upstream browser editor adapter. New local browser fixtures prove candidate behavior only. Required upstream parity is unavailable, not fabricated or waived: before acceptance record this limitation and the explicit product extension, retain and run existing parity suite, and obey the phase gate's evidence requirements.

## Planning scope and future evidence

Only files under `openspec/changes/add-individual-block-folding/` and the task-owned corrected visualization are authored during this request. Main specifications and production code are unchanged. The visual reference demonstrates controls and independence of children, not a screenshot of implemented Tessera.

Implementation evidence will map each delta scenario to BDD/unit/property/Playwright coverage, capture zero-command/revision checks and complex rich round-trips, record focused/parity/full-verification outcomes and exact hashes, and obtain independent PRE/POST review through the required lifecycle. This planning note does not attest any of those future outcomes.
