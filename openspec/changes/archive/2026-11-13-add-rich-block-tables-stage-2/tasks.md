# Tasks

План активирован явным поручением пользователя после отдельного handoff, свежего независимого PRE и actual phase:pre (см. evidence). Checkbox отмечаются после соответствующих проверок; общая приёмка и archive остаются отдельными выходными условиями. Во всех группах BDD → минимальный RED → production → focused GREEN; любой required FAIL блокирует продвижение. После двух неудачных исправлений одного deterministic defect сначала RCA. Предыдущие phases/archive read-only вне точного approved scope.

## 1. Handoff, PRE и исполнимый BDD

- [x] 1.1 Зафиксировать текущий baseline, upstream pin, inherited dirty inventory и точный allow-list из design; подготовить отдельный handoff с Phase14 selection/Phase08 interchange dependencies и решениями пользователя. Проверка: `git -c core.fsmonitor=false status --short`; `git rev-parse HEAD`; `pnpm exec openspec validate add-rich-block-tables-stage-2 --strict`.
- [x] 1.2 Получить свежий независимый read-only PRE, freeze planning fingerprints, согласовать current control; честная идентификация выбранной модели должна распознаваться существующим classifier без его ослабления. Только после PASS открыть реализацию. Проверка: `pnpm phase:pre`; `pnpm check:phase-gate`.
- [x] 1.3 Перенести planning blueprint RTS201–233 в active tests/bdd feature и создать bindings к реальным independently asserted tests; сохранить stage1 bindings/assertions. Проверка: `pnpm test:bdd --tags @rich-tables-stage-2 --dry-run`; ожидаемый RED до production: `pnpm test:bdd --tags @rich-tables-stage-2`.

## 2. P0 foundation: ключи, view state и сохранность

- [x] 2.1 Создать minimal RED для semantic rich keys, stable ties/empty-last, exact decimal/Gregorian validation, immutable input и legacy guard; добавить permanent fixtures. Проверка: `pnpm test tests/unit/rich-table-sort.test.ts tests/unit/rich-table-view.test.ts`.
- [x] 2.2 Реализовать pure keys/permutation/visibility helpers и публичные exports без platform imports; GREEN и текущий codec round-trip. Проверка: `pnpm test tests/unit/rich-table-sort.test.ts tests/unit/rich-table-view.test.ts tests/unit/rich-tables.test.ts`; `pnpm typecheck`; `pnpm check:boundaries`.
- [x] 2.3 Сначала RED, затем versioned local-preference adapter: validation, graph/block/table scope, SHA baseline, generation guard, storage failure, duplicate tables, foreign reset и own-edit acknowledgement/remap. Проверка: `pnpm test tests/unit/rich-table-view-preferences.test.ts tests/contracts/rich-block-table-views.test.ts`.
- [x] 2.4 Добавить fast-check permutation/comparator/visibility/inverse-map properties и неизменяемые seeds 20261120–20261123; обновить source-map evidence qualification для нового deviation. Проверка: `pnpm test tests/property/rich-block-table-views.test.ts`; `pnpm check:specs`; `pnpm exec openspec validate add-rich-block-tables-stage-2 --strict`.

## 3. P1 сохранённая сортировка

- [x] 3.1 Добавить RED RTS201–209: оба направления, полные rich rows/headers/widths, hidden rows, no-op, invalid key, pending typing, local/saved Undo, two pending Undo/late ack и stale predecessor. Проверка: `pnpm test tests/unit/rich-table-sort.test.ts tests/contracts/rich-block-table-views.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS20[1-9]'`.
- [x] 3.2 Подключить доступные sort controls и единственный tableEditMeta/semantic-save/history path, remap hidden row coordinates и caret; не вводить auto-resort. Проверка GREEN: `pnpm test tests/unit/rich-table-sort.test.ts tests/contracts/rich-block-table-views.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS20[1-9]'`.
- [x] 3.3 Проверить identity/tree/page/reference invariants и настоящий native graph commit/Undo differential; создать candidate table fixture с отдельным provenance. Проверка: `pnpm test tests/parity/rich-block-table-views.test.ts tests/parity/rich-block-tables.test.ts`; `pnpm test tests/unit/editor-client-publish.test.ts tests/unit/editor-authority.test.ts`.

## 4. P1 фильтрация и P0 восстановление видимости

- [x] 4.1 Добавить RED RTS210–212/220: AND predicates, invalid operands, empty result, counts, max10/1000char и edited-row keep-visible/composition. Проверка: `pnpm test tests/unit/rich-table-view.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[0-2]|RTS220'`.
- [x] 4.2 Реализовать Apply/Cancel filter form, общую reader/editor visibility projection, separate clear-filters/Show-all/reset actions и accessible counts; keep-active-row без мутации native model. Проверка GREEN: `pnpm test tests/unit/rich-table-view.test.ts tests/contracts/rich-block-table-views.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[0-2]|RTS220'`.
- [x] 4.3 Закрепить zero graph-command/revision/history invariants, debounce/draft independence, пустую таблицу и preference restart/reset. Проверка: `pnpm test tests/contracts/rich-block-table-views.test.ts tests/unit/rich-table-view-preferences.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[6-9]|RTS228'`.

## 5. P1 столбцы, P2 строки и безопасный clipboard

- [x] 5.1 Добавить RED RTS213–215/221–223/233: hide/restore, header/last-column guards, all-data-hidden recovery, focus, physical range gaps, readonly legacy и view-aware keys. Проверка: `pnpm test tests/unit/rich-table-view.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[3-5]|RTS22[1-3]|RTS233'`.
- [x] 5.2 Реализовать controls и hidden decorations, keyboard/caret guards и explicit action reasons, Show-all-before-structure; одиночный edit/resize сохраняет полный документ. Проверка GREEN: `pnpm test tests/contracts/rich-block-table-views.test.ts tests/property/rich-block-table-views.test.ts`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[3-5]|RTS22[1-3]|RTS233'`.
- [x] 5.3 Сначала RED, затем full/visible-copy distinction RTS230–232 с rich rectangle, empty result/loss/limits; legacy profiles неизменны. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS23[0-2]'`; `pnpm test tests/unit/rich-table-interchange.test.ts tests/unit/rich-table-clipboard.test.ts tests/parity/import-export.test.ts`.

## 6. P1 верхняя и P2 левая закреплённые шапки

- [x] 6.1 Создать RED RTS224–226: pin top/left/both/absent-header, resized/hidden columns, corner scopes, small-height fallback, zoom и horizontal overflow. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS22[4-6]'`.
- [x] 6.2 Реализовать single-semantic-DOM sticky table viewport, offsets/background/stacking/focus reveal и локальные pin preferences без graph mutation. Проверка GREEN: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS22[4-6]'`; `pnpm test tests/contracts/rich-block-table-views.test.ts`.
- [x] 6.3 До принятия CSS закрепить exact fixture/raw sample метод и выполнить frozen stage1/new view/sort/scroll budgets из design; на FAIL RCA и исправление, не изменение budget. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep performance`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep performance`.

## 7. Доступность и lifecycle

- [x] 7.1 Добавить RED RTS216–219/227–229 на page/journal/event, клавиатуру/IME/Escape/live counts, 360/1280px × zoom0.5/1/2, invalid storage/legacy и non-destructive reset; затем исправить интеграцию в scope. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep 'RTS21[6-9]|RTS22[7-9]'`; `pnpm test tests/unit/rich-table-view-preferences.test.ts`.
- [x] 7.2 Создать isolated Electron RED→GREEN: local view restart, saved sort restart/Undo, pending-close/stale recovery, corrupt storage; не использовать пользовательские профили. Проверка: `pnpm build:desktop`; `pnpm test:desktop tests/desktop/rich-block-table-views.spec.ts`.
- [x] 7.3 Обновить contextual shortcut help/source-map и traceability каждого RTS к actual fixture/test/command; архитектурные docs менять только при explicit decision. Подготовить usability script без выдачи прогнозного CX за измеренный. Проверка: `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts --grep RTS229`; `pnpm check:specs`; `pnpm exec openspec validate add-rich-block-tables-stage-2 --strict`.

## 8. Общая приёмка и закрытие

- [x] 8.1 На immutable implementation freeze последовательно выполнить stage2 и stage1 BDD/UI, оба Electron lifecycle suites и retained editor regressions без skips/retries под видом PASS. Проверка: `pnpm test:bdd --tags @rich-tables-stage-2`; `pnpm test:bdd --tags @rich-tables-stage-1`; `pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-block-tables.spec.ts`; `pnpm test:desktop tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-block-tables.spec.ts`; `pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/block-structure-keys.spec.ts`.
- [x] 8.2 Выполнить обязательный native parity и полный verify, сохранить actual outputs/raw samples и inherited preservation audit. Проверка: `pnpm test:parity`; `pnpm verify`; `pnpm exec openspec validate --all --strict`; `pnpm check:phase-gate`.
- [x] 8.3 Провести OpenSpec Verify, свежий независимый POST на exact immutable fingerprints, затем actual machine POST; false model eligibility/required failure — стоп и fresh review. Проверка: `pnpm exec openspec validate add-rich-block-tables-stage-2 --strict`; `pnpm phase:post`.
- [x] 8.4 Только после всех exits sync/archive, byte-preserving report relocation и task update, locked HANDOFF_REQUIRED и fresh archive review; не запускать следующий этап автоматически. Проверка: `pnpm exec openspec validate --all --strict`; `pnpm check:phase-gate`; `pnpm exec openspec list --json`.

Responsive refinement of existing6.1/6.2/7.1: implement and assert width-based left-pin suspension/restoration per the supplemental PRE amendment, keeping the original scope and all other acceptance criteria. No new phase or deferred feature.

Measurement refinement of pending6.3/8.1/8.2: subject to supplemental independent PRE and actual phase:pre, use trace-off only for the three isolated performance cases. Preserve all143 UI identities, native inputs, full samples, thresholds and existing failures. Functional/BDD/Electron tracing remains unchanged. Final acceptance reruns every required command on the unchanged approved implementation freeze.
