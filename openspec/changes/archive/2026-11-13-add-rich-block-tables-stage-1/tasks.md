# Tasks

Все пункты относятся к будущему apply; в planning turn ни один не считается выполненным. Требуемый RED в задачах означает документированный ожидаемый failure нового теста до production edit, затем GREEN тем же command; существующий неожиданный FAIL блокирует продвижение. Каждая группа начинает с BDD, добавляет свои минимальные failing tests и завершает focused regression; final group не заменяет эти проверки.

## 1. Handoff и PRE (slice A)

- [x] 1.1 Подготовить отдельный handoff к `add-rich-block-tables-stage-1` в Phase07 UI с явно перечисленными Phase14 codec/selection, Phase08 rich interchange и worker-settlement repairs; зафиксировать исходный dirty inventory, baseline, точные пути из design и честные model roles без изменения чужих файлов. Проверка: `git status --short`; `git rev-parse HEAD`; `pnpm exec openspec validate add-rich-block-tables-stage-1 --strict`.
- [x] 1.2 Провести свежий read-only PRE по неизменяемым артефактам/BDD/decision пустой таблицы, записать непустые fingerprint evidence и только затем активировать согласованный control record. Проверка: `pnpm phase:pre`; `pnpm check:phase-gate`. При MODEL_SWITCH_REQUIRED или FAIL остановиться, не писать production.
- [x] 1.3 Перенести BDD blueprint в tests/bdd/features и добавить bindings RBT01–31 плюс retained settlement/Escape regressions без UI-only заглушек; проверить отсутствие undefined/ambiguous steps. Проверка: `pnpm test:bdd --tags @rich-tables-stage-1 --dry-run`; ожидаемый RED до реализации: `pnpm test:bdd --tags @rich-tables-stage-1`.

## 2. Канонический round-trip и legacy guards (slices B/C)

- [x] 2.1 Для RBT03–05/RBT08 создать fixture corpus1x1/3x3/matrix/header/list/heading/legacy spans/opaque и минимальные failing codec/adapter tests. Проверка RED: `pnpm test tests/unit/rich-tables.test.ts tests/unit/rich-table-commands.test.ts`.
- [x] 2.2 Реализовать только нужные table content guards, lossless adapter и list authoring validation в существующем schema1 без переклассификации неизвестных узлов. Проверка GREEN: `pnpm test tests/unit/rich-tables.test.ts tests/unit/rich-table-commands.test.ts`; `pnpm test tests/unit/rich-roundtrip.test.ts tests/unit/rich-opaque.test.ts`.
- [x] 2.3 Добавить fast-check генераторы прямоугольных таблиц/headers/lists и invariants round-trip, opaque preservation, несоздания graph blocks; сохранить seed любого дефекта. Проверка: `pnpm test tests/property/rich-block-tables.test.ts`; `pnpm typecheck`.

## 3. Пустая таблица, сохранение и история (slice B)

- [x] 3.1 Закрепить RBT19–24 и retained empty-text/empty-section/meaningful-metadata regressions:1x1 и multi-cell, commit/Escape/navigation/late ack, локальный и saved Undo. Добавить минимальные failing unit/contract tests. Проверка RED: `pnpm test tests/unit/rich-table-settlement.test.ts tests/contracts/rich-block-tables.test.ts`.
- [x] 3.2 Добавить общий structural-table-content predicate и использовать его в UI/worker settlement; сохранить существующие metadata/children exclusions и no-op replay. Проверка GREEN: `pnpm test tests/unit/rich-table-settlement.test.ts tests/contracts/rich-block-tables.test.ts tests/contracts/rich-editor-section.test.ts`.
- [x] 3.3 Добавить минимальный failing test на typing→action→autosave→Undo, двойной pending Undo и stale draft; затем реализовать scoped history/save boundaries, сохранив one publication/operation. Проверка RED→GREEN: `pnpm test tests/contracts/rich-block-tables.test.ts`; `pnpm test tests/unit/editor-client-publish.test.ts tests/unit/editor-authority.test.ts`.
- [x] 3.4 Обновить source-map для принятого product deviation и узкого worker repair, приложить фактические commands/results, не заявляя native table parity. Проверка: `pnpm check:specs`; `pnpm test tests/parity/rich-block-tables.test.ts` после создания этого теста в задаче9.1; до этого проверять source-map через `pnpm exec openspec validate add-rich-block-tables-stage-1 --strict`.

## 4. Создание, шапки и содержимое (slice C)

- [x] 4.1 Для RBT01–05 добавить failing tests вставки в styled caret/unsupported context, размеров/лимитов, трёх templates, top+left corner, форматирования только целевого inner paragraph. Проверка RED: `pnpm test tests/unit/rich-table-commands.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep RBT0`.
- [x] 4.2 Реализовать table insertion и accessible controls внутри существующего editing menu; добавить списки обоих видов и H1–H6 в ячейки через existing commands, guarded header toggle. Проверка GREEN: `pnpm test tests/unit/rich-table-commands.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep RBT0`.
- [x] 4.3 Проверить legacy spans/opaque fallback и отсутствие mount-time rewrites на новых/старых fixtures. Проверка: `pnpm test tests/unit/rich-tables.test.ts tests/property/rich-block-tables.test.ts`; `pnpm check:boundaries`.

## 5. Клавиатура и диапазоны (slice D)

- [x] 5.1 Для RBT09–12/RBT16 написать failing tests table-first Tab в list, append-last-row, exit-before/after, list Enter/empty-item exit, CtrlEnter, Escape stack и composition. Проверка RED: `pnpm test tests/unit/rich-table-keyboard.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT09|RBT10|RBT11|RBT12|RBT16'`.
- [x] 5.2 Реализовать scoped key ownership и labelled new-paragraph/indent/outdent/after-table/select-cell controls, pointer/keyboard range selection без перехвата обычного текстового ShiftArrow. Проверка GREEN: `pnpm test tests/unit/rich-table-keyboard.test.ts tests/unit/rich-table-selection.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT09|RBT10|RBT11|RBT12|RBT16'`.
- [x] 5.3 Обновить contextual shortcut catalog; закрепить regression для section/plain Enter и exact physical block AltArrow. Проверка: `pnpm test:e2e tests/e2e/rich-editor-section.spec.ts`; `pnpm test tests/unit/editor-keymap.test.ts`; `pnpm test:bdd --tags @rich-tables-stage-1`.

## 6. Clipboard (slice D)

- [x] 6.1 Для RBT13–16/RBT28–29 добавить failing HTML/TSV fixtures Excel/Sheets, trailing empty cells/rows, quoted multiline fields, match/mismatch ranges,1cell text, expansion, malicious attrs, oversize/depth, article-paste ownership и раздельные literal-paste regressions внутри/вне tables с явным paste-as-table. Проверка RED: `pnpm test tests/unit/rich-table-clipboard.test.ts`.
- [x] 6.2 Реализовать table clipboard parser/copy/cut/clear и приоритет перед article-paste, validate-before-dispatch и one undo unit; при отказе сохранить исходный draft. Проверка GREEN: `pnpm test tests/unit/rich-table-clipboard.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT13|RBT14|RBT15|RBT16'`.
- [x] 6.3 Добавить property tests clipboard rectangle bounds, empty positions, copy→paste semantic equality и permanent regression fixtures; сохранить существующую literal/article вставку. Проверка: `pnpm test tests/property/rich-block-tables.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep clipboard`.

## 7. Структура, размеры и читатель (slice E)

- [x] 7.1 Для RBT06–08/RBT17–18 добавить failing row/column CRUD/reorder/last-dimension/width tests и read-to-edit empty-cell selection. Проверка RED: `pnpm test tests/unit/rich-table-commands.test.ts tests/unit/rich-table-selection.test.ts`.
- [x] 7.2 Реализовать insert/delete/move controls, перенос widths с колонкой, guarded legacy spans и one-gesture resize с cancel/pass-end handling. Проверка GREEN: `pnpm test tests/unit/rich-table-commands.test.ts tests/contracts/rich-block-tables.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT06|RBT07|RBT08|RBT17'`.
- [x] 7.3 Реализовать reader/editor header scope и согласованные widths/list rendering, table-local scroll, table-aware logical caret без remount editor. Проверка: `pnpm test tests/unit/rich-table-selection.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep RBT18`.
- [x] 7.4 Добавить property sequence tests insert/delete/move/resize/undo: прямоугольность, content multiset после move, header band, immutable inputs, children/page/UUID invariants. Проверка: `pnpm test tests/property/rich-block-tables.test.ts`; `pnpm check:boundaries`.

## 8. Семантический обмен таблицами (slice F)

- [x] 8.1 Для RBT25–27/RBT30–31 добавить failing tests GFM escaping/separator, HTML rich matrix, empty1x1, resized otherwise-simple table, lists/heading/width/typography, explicit opaque-loss reporting и прямой regression существующего documentToMarkdown. Проверка RED: `pnpm test tests/unit/rich-table-interchange.test.ts`.
- [x] 8.2 Реализовать pure table serialization в domain и reimport adapter через semantic parsers; существующий public documentToMarkdown делегирует table ветку общему serializer с HTML для explicit widths/non-GFM attrs; ввести «Копировать таблицу в Markdown» рядом с HTML/TSV copy, не менять legacy plain page export profile. Проверка GREEN: `pnpm test tests/unit/rich-table-interchange.test.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT25|RBT26|RBT27|RBT30|RBT31'`.
- [x] 8.3 Добавить generated semantic round-trip tests и regression неизменённого Markdown/Org graph import/export. Проверка: `pnpm test tests/property/rich-block-tables.test.ts`; `pnpm test tests/parity/import-export.test.ts`; `pnpm test:bdd --tags @rich-tables-stage-1`.

## 9. Lifecycle и evidence (slice F)

- [x] 9.1 Создать differential regression fixtures для общих graph/reference observables и candidate-only RBT corpus с pinned SHA/provenance; не нормализовать away table semantics. Проверка: `pnpm test tests/parity/rich-block-tables.test.ts tests/parity/outliner.test.ts tests/parity/parser-references.test.ts`; любой required native failure/unavailability блокирует закрытие.
- [x] 9.2 Для RBT18–24 создать isolated Electron restart tests, pending-save close/stale rejection recovery на page/journal/event surfaces, не использовать пользовательский профиль. Проверка RED→GREEN: `pnpm test:desktop tests/desktop/rich-block-tables.spec.ts`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts`.
- [x] 9.3 Проверить pointer/keyboard accessibility, header relationships,360/1280px и zoom0.5/1/2; добавить benchmark mount/input/paste с неизменяемыми бюджетами из design и raw samples. Проверка: `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --grep 'RBT18|performance|accessibility'`.
- [x] 9.4 Обновить evidence/traceability map каждого RBT→test→fixture→command, source-map и фактически затронутые архитектурные решения без повышения evidence kind. Проверка: `pnpm check:specs`; `pnpm exec openspec validate add-rich-block-tables-stage-1 --strict`; `pnpm check:phase-gate`.

## 10. Общая приёмка и закрытие

- [x] 10.1 На frozen implementation запустить весь этап и неизменённые regression suites. Проверка: `pnpm test:bdd --tags @rich-tables-stage-1`; `pnpm test:e2e tests/e2e/rich-block-tables.spec.ts`; `pnpm test:desktop tests/desktop/rich-block-tables.spec.ts`; `pnpm test:parity`; `pnpm verify`.
- [x] 10.2 Выполнить OpenSpec verify по всем artifacts/exit criteria; получить свежий read-only POST с hashes/actual command results и честными model/evidence fields. Проверка: `pnpm exec openspec validate add-rich-block-tables-stage-1 --strict`; `pnpm phase:post`; `pnpm check:phase-gate`. Отсутствующий native exit не заменять candidate-only PASS.
- [x] 10.3 Только после всех exits синхронизировать и архивировать change по archive workflow, проверить main specs и оставить следующий этап отключённым до отдельного handoff. Проверка: `pnpm exec openspec validate --all --strict`; `pnpm check:phase-gate`; `pnpm exec openspec list --json`.
