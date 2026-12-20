# Design

## Context

Основание: proposal.md и согласованное направление обсуждения от 2026-11-15. `useRichTableViews` создаёт массив TableViewPanel, `main.tsx` помещает его перед editorBody/в BasicBlockView.editing.menu. Панель использует details/summary и вычисляет доступную высоту pin viewport через собственную высоту. Поэтому одного CSS position недостаточно: нужна привязка к таблице, lifecycle и независимое измерение шапок.

Действующие RTS210–229 требуют reader/editor доступности, live counts, zero-result recovery, no-op без settlement, IME и сохранения pins. DOM summary не является публичным контрактом. Новая панель сохраняет эти гарантии. Изменяются только способы вызова в затронутых старых тестах; прежние проверки не ослабляются.

## Goals / Non-Goals

Goals: близость управления к таблице, отсутствие layout shift, корректные вложенные scroll containers, focus и touch, сохранение содержимого и предпочтений.

Non-goals: новые операции таблицы, новые UUID/schema/RPC, изменение сортировки или persistence, автоматический spacer, ручное перетаскивание панели, реализация stage3. Планирование создаёт только файлы этого change; CURRENT_PHASE остаётся за текущей работой.

## Decisions

### 1. Контекст и открытие

Кнопка «Вид таблицы N», иконка ellipsis; 30×30 CSS px fine pointer, 44×44 coarse pointer. Tooltip вспомогательный, accessible name обязателен. Видна при pointer над таблицей/кнопкой/панелью, selection в таблице, focus в controls; активные filters/hiding дополнительно оставляют компактный индикатор доступным. На touch кнопка видна у каждой видимой таблицы. Hover не открывает форму. Доступ с клавиатуры через существующий Alt+F10 toolbar и именованную команду «Вид текущей таблицы»; прежние команды и Tab внутри ячеек сохраняются.

Уход указателя через 8px зазор не закрывает кнопку: общий interaction region и 200ms задержка скрытия hover-only trigger; focus/открытая панель задержкой не ограничиваются. При нескольких таблицах hover может показать их кнопки, но открыта ровно одна панель на application pane. Открытая форма не переключается по hover. Нажатие другой кнопки явно переключает контекст.

### 2. Координаты и ограниченное прилипание

V — пересечение visual viewport и видимой части application pane после закреплённой шапки и внешних clipping ancestors. Внутренний `.tableWrapper` используется как якорь и граница таблицы, но не как clipping container для формы, иначе панель невозможно показать выше таблицы. T — фактический внешний rect видимого table wrapper, не rect всех прокручиваемых строк. При отсутствии отдельного wrapper используется table rect. Одна система координат; CSS zoom/visualViewport переводятся в неё явно.

Зазор g=8 CSS px. В standard overlay mode высота H ограничена min(360, V.height−16), ширина предпочтительно320, минимум240, максимум V.width−16. При V.width<256 используется доступная ширина. По X: левый край видимого пересечения T с V, clamp в V с отступом8. По Y:

`y = min(max(T.top − H − g, V.top + g), T.bottom − H)`.

Та же формула для кнопки с её собственной высотой. Если достаточно места, низ панели находится над T.top; иначе панель прилипает сверху. Выталкивание снизу имеет приоритет над top clamp, поэтому панель может уходить вверх за V. Portal слой обрезает её по V, а не по contenteditable. Вне пересечения T и V контекстные элементы скрываются. По scroll не применяется анимация координат.

Открытие не резервирует место и не изменяет T, соседние блоки, preferred height, selection или scroll offsets. Меню может перекрывать содержимое сверху, но ни при каком режиме не должно попадать в другую application pane.

### 3. Короткие таблицы и малая область

Короткая таблица определяется геометрически: T.height < H + R + g, где R — реальная высота шапки плюс первой видимой строки данных, минимум44px; без данных R=44px для empty-state/recovery. Число строк само по себе не критерий.

При открытии: (a) полностью над таблицей, если помещается; (b) справа, затем слева, если есть свободная ширина панели+8 и высота V; (c) свободная область над/под T, выбирается большая, при равенстве верхняя, если её высота≥160px; (d) отдельный компактный режим «Настройки таблицы N» поверх своей application pane с кнопкой «Вернуться к таблице». Режим (d) — доступный modal dialog только для этой pane, фон inert, фокус удерживается внутри; допускается перекрытие таблицы. При software keyboard остаются достижимыми заголовок/закрытие, сфокусированное поле и Apply через внутреннюю прокрутку; 160px — порог выбора, не принудительный min-height.

В режимах (b/c) панель не перекрывает видимый rect короткой таблицы, не ограничена её нижним краем, но исчезает при полном уходе T из V. В (d) фон не прокручивается пользователем; закрытие восстанавливает прежнее положение. DOM таблицы не размонтируется. Автоматическое выталкивание таблицы исключено.

Выбранную сторону сохраняем, пока она удовлетворяет ограничениям. Переход на другую сторону только при потере допустимости; возврат в более предпочтительный режим — после закрытия/нового открытия. Изменение размеров формы/таблицы, фильтра, окна или zoom пересчитывает допустимость. Это исключает скачки между сторонами на каждом scroll.

### 4. Форма и focus lifecycle

Один semantic dialog с разделами Сортировка / Фильтры / Видимость / Закрепление; один раскрытый раздел, по умолчанию Сортировка, последний выбранный сохраняется на время mount блока. Копирование full/visible и Show all/reset остаются именованными действиями. Заголовок, закрытие, статус и Apply доступны при внутренней прокрутке. Не используется role=menu для формы с inputs.

Click/Enter/Space открывает форму, сохраняет editor selection bookmark и переводит focus в её заголовочную кнопку/первый подходящий control. Pointerdown на controls не должен активировать outer block settlement. Во время IME открытие, требующее смены focus, откладывается до compositionend; hover не вмешивается в составной ввод.

Escape сначала закрывает внутренний select/popup, затем форму без применения filter draft, затем возвращает focus на trigger, если он видим. Повторное действие возвращения в таблицу использует mapped bookmark. Click по ячейке закрывает форму и сохраняет новое место клика, не восстанавливая старый caret поверх него. Click снаружи не перехватывает целевое действие. Filter draft хранится в памяти текущего table session и восстанавливается при повторном открытии; закрытие/scroll не применяет его. Навигация из блока завершает его lifecycle и сбрасывает незаписанный filter draft; applied view остаётся сохранённым. Ошибка validation оставляет форму и ввод.

Когда standard overlay уходит вверх, он обрезается по V. Если focused control стал невидимым, закрыть форму, сохранить draft и передать focus доступной кнопке той же таблицы; если таблица/кнопка исчезла — focus стабильному host без scrollIntoView и без изменения графа. При полном уходе T панель закрывается, при возвращении самостоятельно не открывается. При уничтожении/replacement/неоднозначном root mapping панель закрывается и не переносит draft/операции на другую таблицу. Однозначный local map может обновить session address.

### 5. Нулевой результат и сохранение шапок

Вне скрываемых tr остаётся table-local empty-state с «Показать всё», accessible counts и trigger. Минимальная зона44px является представлением пустого результата, существует независимо от открытости формы; это не spacer под меню. Unsupported tables сохраняют trigger/reason, операции disabled.

Viewport шапок измеряется от pane и table host независимо от panel height/open/tab state. Сохраняются cap480, минимум header+data row, left-width fallback и one-semantic-table из stage2. Отдельный DOM overlay не клонирует table/cells. Refs на host/pane передаются явно, а не ищутся через panel.closest после portal.

### 6. Архитектура, операции и scope

UI-only geometry module принимает rects/размеры и возвращает placement; controller владеет open/hover/session/bookmark/draft, DOM adapter наблюдает scroll/resize/visualViewport. Установка listeners только для видимых trigger/открытой панели; cleanup на unmount. Не читать все ячейки на каждый scroll. Pure geometry тестируется без DOM. Предпочтительно применить уже используемый Floating UI DOM для collision/update; прямой import требует объявленной зависимости owning package, не зависимости через чужой private src. Добавление Radix не требуется.

Dependency direction сохраняется: apps → публичный editor-ui/graph-client → domain → worker/adapters. UI stores не содержат авторитетную копию графа. Открыть/закрыть/scroll: только UI, 0 semantic graph commands/revisions/history. Apply filter/hide/pin: существующий локальный preference store. Sort: существующий prepare → проверка live doc/session → semantic save queue → worker commit → штатный revision-aware settlement; новая панель не создаёт второй канал публикации. Stale/error/Retry остаются текущими, повторный click busy не дублирует intention. Потеря session запрещает действие до dispatch.

Предварительный allowlist: apps/web/src/{rich-table-view-controls.tsx,rich-table-view-overlay.tsx,rich-table-view-placement.ts,main.tsx,style.css,keyboard-shortcuts.ts}; reader/BasicBlockView и публичные editor-ui integration files только при конкретной необходимости, перечисленной на handoff. Tests: новые unit/property/contracts/e2e/desktop rich-table-view-overlay, новые BDD feature/steps; existing table-view E2E/desktop и bindings только перенос invocation. package.json/lock только при прямой зависимости. Worker/domain/schema/preferences format вне scope. Предыдущие этапы read-only: каждая необходимая правка унаследованного файла требует snapshot и явного scope решения до независимого PRE.

### 7. CX и оценка

Оценка одного разработчика с тестами, без ожидания review; прогноз, не измеренный CX.

| Срез | Приоритет CX | Трудоёмкость |
| --- | --- | --- |
| Trigger, правильная table session, одна панель, keyboard/focus | P0: поиск управления и предотвращение неверной цели | 2–3 дня |
| Overlay, scroll bounds, portal, независимый pin viewport | P0: отсутствие прыжков/потери контекста | 2–3 дня |
| Короткая таблица, empty state, touch/zoom/keyboard | P0: достижимость и сохранность данных | 2–3 дня |
| Секции/статусы и регрессии, BDD/parity/полные gates | P1 по компактности; проверки обязательны | 2–4 дня |

Итого ориентир9–13 рабочих дней, уверенность средняя. Резерв при сложной интеграции focus/portal до30%. Все четыре среза входят в приёмку change; адаптация не откладывается на будущий этап. CX проверять задачами поиска, настройки короткой таблицы и возврата к ячейке; пользовательские измерения не подменять автоматическими тестами.

## Risks / Trade-offs

- Portal ломает closest/outer handlers → explicit host refs и контракт отсутствия settlement.
- Уход focus под clip → закрытие с recoverable draft и безопасным focus без автопрокрутки.
- Изменение высоты при filters/pins → независимые измерения, hysteresis выбранной стороны, тест ResizeObserver loop.
- Короткая таблица слишком мала для формы → боковой/отдельный режим явно ослабляет bottom bound, не маскируется под standard overlay.
- Существующие tests используют summary → точечное обновление вызова, неизменные behavior assertions и baseline budgets.

## Migration Plan

После отдельной команды реализации: handoff/scope snapshots → fresh PRE → machine PRE → BDD/RED → implementation → обязательная приёмка → fresh POST/machine POST → sync/archive/fresh archive review. Откат только UI changes, без миграции или удаления preferences. Текущая работа других changes и CURRENT_PHASE не изменяются планированием.

## Handoff scope repair — 2026-11-15

Source inspection for the independent handoff found four additional exact inherited dependencies: `packages/editor-ui/src/rich-table-view-extension.ts` has two summary-based all-hidden focus fallback selectors; `tests/unit/automatic-save-conflict.test.ts`, `tests/unit/rts216-identity-restoration.test.ts` and `tests/unit/table-view-coordinate-options.test.ts` invoke the old group/summary. Include these four paths and original snapshots in the fresh PRE allowlist. The renderer repair replaces only the stale focus target with the contextual accessible trigger/control, preserving all-hidden navigation, IME and graph semantics. Old test adaptations may explicitly open/reopen the owned form, select its section and follow its accessible role/trigger after cell actions. Their assertions, canonical expectations, timing thresholds, scenarios and fixtures remain unchanged. Verify these three retained suites explicitly with `pnpm test tests/unit/automatic-save-conflict.test.ts tests/unit/rts216-identity-restoration.test.ts tests/unit/table-view-coordinate-options.test.ts` in addition to full verify. This is a bounded repair across the previous renderer/test dependency boundary, not permission for domain/worker/preferences changes.

## Research provenance

Источники изучены в предыдущем исследовании 2026-11-15; размещение для Tessera — проектное решение, не утверждение о полном совпадении с продуктами.

- https://www.blocknotejs.org/docs/react/components — scoped portals и контекстные controls.
- https://ckeditor.com/docs/ckeditor5/latest/features/tables/tables.html#table-contextual-toolbar — активация по table/cell selection.
- https://www.notion.com/help/columns-headings-and-dividers — меню около simple table.
- https://floating-ui.com/docs/shift и https://floating-ui.com/docs/size — collision limits и ограничение размера.
- https://www.radix-ui.com/primitives/docs/components/popover — form popover/focus patterns; не новая обязательная зависимость.
- https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html и https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html — hover/focus и достижимость.

## Explicit RTS216 cancellation adaptation (implementation repair)

The approved TVP10 product decision retains an unapplied filter draft across Escape dismissal and reopening. The inherited RTS216 restored-predicate scenario used Escape as its cancellation invocation and expected applied values afterward. Those old invocation semantics conflict with TVP10. Preserve every existing value/graph/count assertion, test identity, fixture and deferred digest schedule. Adapt only the two cancellation invocations in that scenario to the existing named `Отменить ввод фильтров` control. Keep its assertions of restored applied values, inspectable restored predicates and pending-load draft preservation. Add/reuse dedicated TVP10 tests proving Escape closes without applying and reopening restores the draft; explicit cancel restores applied values without graph writes. No other retained semantic expectation is changed, no test is removed, no timing threshold is raised. Section navigation/opening remains presentation adaptation already approved. Require a fresh independent bounded PRE and actual machine PRE before changing these two invocations. The 25-path scope and frozen predecessor inventories remain unchanged.
## Additional retained cancellation invocation: RTS229 viewport loop

Static audit of every remaining Escape invocation found the same approved TVP10 conflict in one further source location: the input filled with `abandoned` in RTS229 journal/event keyboard personal-view tests, repeated at both widths and three zooms. It expects the applied empty value after cancellation. Extend the bounded cancellation adaptation to this one source location only: invoke the existing table-owned `Отменить ввод фильтров` button, preserving the empty-value assertion, pin/reset assertions, final graph equality, both scenario identities, viewport/zoom loops and budgets. RTS229's separate keyboard-controls Escape scenario keeps its Escape invocation because it does not assert discarded draft values. Original RTS216 approval remains limited to its prior two invocations. Dedicated TVP10 Escape + explicit-cancel tests continue to prove both distinct product actions. No production change or scope expansion is required. Require a fresh independent bounded PRE and actual machine PRE before this additional invocation edit.
Pin viewport repair from retained RTS226: decoupling the expanded form removed all space previously occupied by the collapsed affordance. Keep a fixed44CSS px contextual-control reserve in the pin-viewport calculation, independent of whether the form is open, its selected section, validation or filter count. The existing48px pane allowance and480px cap remain. This leaves a usable contextual target in the constrained pane and preserves temporary pin suspension at190px and automatic resumption without changing requested pins. Never measure or subtract the expanded form. Retained RTS226 is the permanent RED regression; rerun independent-form TVP14 and retained pin geometry/matrix checks before acceptance.

# Bounded editor-regression execution repair

Observed: acceptance-r5 retained-editor executed71 passing cases, then failed RES04-05 body-row at the initial go('/') bootstrap, before the tested formatting action. Its native trace console records net::ERR_NO_BUFFER_SPACE loading /src/draft-boundary.ts. Preserve that failed report/trace; none of its partial71 results count as complete editor acceptance. Native telemetry after browser shutdown showed available physical/virtual memory,16384 dynamic TCP ports with limited exclusions, no remaining owned test Edge process, and no demonstrated whole-host port exhaustion. The precise exhausted resource is not established. Chromium maps Windows WSAENOBUFS to NO_BUFFER_SPACE; Microsoft defines it as insufficient socket buffer/queue resources. This supports treating it as a bootstrap transport/resource fault, not proof of a renderer behavior defect. Do not change global network/registry settings or terminate unrelated processes.

Primary references: [Chromium error mapping](https://chromium.googlesource.com/chromium/src.git/+/be46c60078d52078152906df781aea0728978390), [Microsoft Winsock errors](https://learn.microsoft.com/en-us/windows/win32/winsock/windows-sockets-error-codes-2). Bounded process lifetime is a mitigation to verify, not a claimed proven OS root-cause fix.

Proposed execution: run the same108 retained editor identities in sequential fixed partitions of at most20 using unchanged Playwright config/globalSetup, real msedge, one worker, zero retries, existing timeouts, all assertions/fixtures/schedules unchanged. Each partition gets the normal fresh browser/Vite lifetime and its existing isolated SQLite server profile. Use native --list inventory and compare to the original frozen retained-ui-inventory; exact escaped title+file grep partitions cover every identity exactly once. Reject any missing/extra/duplicate identity, skip, flaky result, retry, failed batch or source drift; stop immediately. Re-run all108, not just the failed case or a chosen suffix. Store each native raw JSON/log/trace and a separately labelled composite acceptance receipt; never relabel the composite as native Playwright output. Performance tests retain their original three unpartitioned invocations and unchanged sample methodology/budgets. No existing config, test source, support fixture, dependency or production file changes are authorized.

The implementation/test sources remain byte-identical to acceptance-r5. Its completed focused20, retainedviews55, overlay80 and retainedtables88 may qualify as source-identical successful receipts only after matching every implementation/test source hash and original raw report hash; the incomplete editor run never qualifies. The final verification, native parity, desktop, BDD, performance, OpenSpec validation, fail-closed inherited audit, independent POST and machine POST remain mandatory. Treat all eligible receipts as one unchanged implementation freeze, with honest execution provenance; do not re-execute already passing unaffected jobs just to manufacture a later timestamp.

This repair is confined to change-owned evidence/orchestration files and this explicit design amendment; the25-path implementation scope and70225 inherited-byte protection remain. Require a fresh independent bounded read-only PRE and actual machine PRE before using the new executor or resuming acceptance. Preserve all prior reports/manifests/snapshots. Final independent POST must assess exact partition union, raw zero-retry results, retained source/fixture hashes, eligibility of earlier receipts and the remaining runtime limitation. No archive or next phase is authorized by this PRE.

## Bounded desktop fixture adaptation

The exact two desktop test adaptations, runtime-history boundary and unaffected prior-evidence qualification are defined in evidence/desktop-adaptation-plan.md and its fingerprinted proposed files. No production change or history persistence is introduced. A fresh bounded PRE and actual machine PRE precede these edits; all9 desktop identities and remaining acceptance checks must pass. Historical25-source qualifiers stay immutable; the new explicit qualifier admits only the reviewed two desktop test diffs.
