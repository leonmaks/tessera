# Tasks

Все пункты относятся к будущей реализации. Planning complete не означает PRE PASS или разрешение реализации. Каждая RED/GREEN пара сохраняет фактические результаты; не принимать FAIL за выполненный GREEN.

## 1. Handoff и независимый PRE

- [x] 1.1 После отдельного запроса реализации подготовить handoff с новым dirty inventory, точным allowlist, snapshots затронутых файлов предыдущих этапов, frozen baseline и честными model roles; учесть текущий CURRENT_PHASE и параллельные changes. Проверка: `pnpm exec openspec validate relocate-rich-table-view-controls --strict`; `pnpm check:phase-gate`.
- [x] 1.2 Получить свежий read-only PRE с fingerprints планов/BDD/границ и провести actual transition; production до PASS запрещён. Проверка: `pnpm phase:pre`.

## 2. BDD и геометрия

- [x] 2.1 Перенести bdd/table-view-overlay.feature в tests/bdd/features/rich-table-view-overlay.feature, написать изолированные bindings с уникальными artifact directories и retry0; получить ожидаемый RED TVP01–15 без undefined steps. Проверка: `pnpm test:bdd --fail-fast --tags @table-view-overlay`.
- [x] 2.2 Создать RED unit/property tests rect intersection, overlay bounds, button, short fallback, stable side, zoom и zero dimensions; fixed seed20261115, не менее1000 generated cases. Проверка: `pnpm test tests/unit/rich-table-view-placement.test.ts tests/property/rich-table-view-placement.test.ts`.
- [x] 2.3 Реализовать UI-only pure placement module по design, получить GREEN и сохранить scenario mapping. Проверка: `pnpm test tests/unit/rich-table-view-placement.test.ts tests/property/rich-table-view-placement.test.ts`.

## 3. Контекст, portal и scrolling

- [x] 3.1 Добавить RED contracts/E2E TVP01–05/09 на selection preservation, one-pane ownership, отсутствие reflow и scroll bounds. Проверка: `pnpm test tests/contracts/rich-table-view-overlay.test.ts`; `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep 'TVP0[1-5]|TVP09' --workers=1 --retries=0`.
- [x] 3.2 Реализовать trigger/controller и pane-scoped overlay, explicit refs и cleanup observers; убрать top-of-block panels, сохранить reader/editor. Получить GREEN. Проверка: `pnpm test tests/contracts/rich-table-view-overlay.test.ts`; `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep 'TVP0[1-5]|TVP09' --workers=1 --retries=0`.

## 4. Короткие таблицы, форма и focus

- [x] 4.1 Добавить RED TVP06–08/10–13: side/free-area/separate mode, 10 filter conditions, IME, Escape, click outside, hidden focus, invalidation, нулевой результат. Проверка: `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep 'TVP0[6-8]|TVP1[0-3]' --workers=1 --retries=0`.
- [x] 4.2 Реализовать fallback modes, labelled sections, in-memory drafts, focus restoration и доступный empty-result host; получить GREEN. Проверка: `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep 'TVP0[6-8]|TVP1[0-3]' --workers=1 --retries=0`.
- [x] 4.3 Добавить RED TVP14 на независимый pin viewport и сохранение Undo/stale; затем отделить измерения шапок от формы и получить GREEN без изменения preference format. Проверка: `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep TVP14 --workers=1 --retries=0`; `pnpm test tests/contracts/rich-block-table-views.test.ts`.

## 5. Lifecycle и совместимость

- [x] 5.1 Добавить RED→GREEN TVP15/browser и isolated desktop restart; проверить empty1x1/unsupported data, local view и ephemeral menu. Проверка: `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts --grep TVP15 --retries=0`; `pnpm build:desktop`; `pnpm test:desktop tests/desktop/rich-table-view-overlay.spec.ts --retries=0`.
- [x] 5.2 Внести только PRE-approved адаптации presentation: summary→contextual trigger, target-scoped dialog lookup, section navigation и reopening после cell actions в существующие тесты/bindings, сохранив assertions, exact identities, fixtures и budgets; обновить contextual help/source-map. Проверка: `pnpm test:bdd --fail-fast --tags @rich-tables-stage-1`; `pnpm test:bdd --fail-fast --tags @rich-tables-stage-2`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-block-tables.spec.ts --grep-invert performance --workers=1 --retries=0`.
- [x] 5.3 Сохранить существующий native oracle и добавить contract coverage отсутствия commands/revisions при UI-only lifecycle; подтвердить semantic sorting/Undo и full/visible copy. Проверка: `pnpm test tests/contracts/rich-table-view-overlay.test.ts`; `pnpm test:parity`.

## 6. Приёмка и закрытие

- [x] 6.1 На одном implementation freeze выполнить полную новую BDD/UI матрицу и старые editor/desktop regressions, собрать exact inventory и raw evidence без skips/flaky/retries. Проверка: `pnpm test:bdd --fail-fast --tags @table-view-overlay`; `pnpm test:e2e tests/e2e/rich-table-view-overlay.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/block-structure-keys.spec.ts --workers=1 --retries=0`; `pnpm test:desktop tests/desktop/rich-table-view-overlay.spec.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-block-tables.spec.ts --retries=0`.
- [x] 6.2 Выполнить отдельно три retained performance cases по неизменной методике stage2 и acceptance.md, сохранить все samples и проверить все budgets. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep performance.fixed.100x50 --workers=1 --retries=0 --trace=off`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep performance.fixed.100x20 --workers=1 --retries=0 --trace=off`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep performance --workers=1 --retries=0 --trace=off`.
- [x] 6.3 Завершить полную проверку, OpenSpec Verify и inherited-byte audit; любой FAIL требует repair/review, не ослабления ожиданий. Проверка: `pnpm verify`; `pnpm test:parity`; `pnpm exec openspec validate --all --strict`; `pnpm check:phase-gate`.
- [x] 6.4 Получить независимый POST exact freeze и actual machine POST. Проверка: `pnpm phase:post`.
- [x] 6.5 После всех exits синхронизировать единственный editor-ui delta, архивировать с byte-preserving evidence relocation, получить fresh archive review, оставить HANDOFF_REQUIRED/NEXT_PHASE_ALLOWED=false. Проверка: `pnpm exec openspec validate --all --strict`; `pnpm check:phase-gate`; `pnpm exec openspec list --json`.
