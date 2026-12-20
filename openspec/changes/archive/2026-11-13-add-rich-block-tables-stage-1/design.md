# Design

## Context

Мотивация и продуктовые границы — proposal.md; нормативные сценарии — specs/editor-ui/spec.md и specs/import-export/spec.md. План подготовлен 2026-11-12; реализация не начата.

Наблюдения по текущему коду:

| Источник | Наблюдение и последствие |
|---|---|
| packages/editor-ui/package.json | Tiptap 3.31.4 и TableKit уже установлены; миграция редактора и установка Pro UI не нужны |
| packages/editor-ui/src/rich-block-editor.tsx | TableKit resizable:false; EnterAsHardBreak priority1001 перехватывает Enter глобально; нужна контекстная таблица key ownership |
| packages/domain/src/rich-document.ts | schema1; таблицы до1000 строк/100 ячеек в строке; cell header/width/colwidth/rowspan/colspan; списки сохраняются как существующие editor-native opaque узлы |
| packages/editor-ui/src/article-paste.ts | текущая HTML-вставка синхронная, инертный template, allow-list, 1М символов/100 уровней; её handler полностью потребляет paste, поэтому новый table clipboard должен иметь явный приоритет |
| packages/editor-ui/src/rich-section-extension.ts | editableSection поддерживает paragraph/heading/safe details, не таблицы/списки; этот этап не расширяет секции |
| apps/web/src/rich-readonly-view.tsx | React-element renderer уже показывает tables и spans; нужны согласованные widths/header scope и точный cell activation |
| apps/web/src/keyboard-shortcuts.ts | сейчас описаны list Tab-indent и table Tab-next; вложенный контекст неоднозначен, нужны table-first applicability и обновлённая справка |
| apps/web/src/main.tsx | settlement выбирается по projectPlain().trim(); table toolbar необходимо встроить в существующий editing pass без второго draft carrier |
| packages/graph-worker/src/portable-editor-runtime.ts | settlement удаляет text-empty leaf, кроме meaningful journal metadata; требуется согласованный structural-content predicate |
| packages/domain/src/rich-document.ts renderBlock | пустая многоколоночная таблица может давать ` | `, а 1x1 — пустую строку; нельзя определять структурное содержимое по этим разделителям |
| packages/domain/src/rich-document.ts markdownBlock/htmlBlock | default для opaque list возвращает пустой результат; экспорт нового rich-table содержимого нельзя оставлять с таким silent loss |
| docs/phase-control/CURRENT_PHASE.md | ACTIVE_CHANGE указывает archived section change; HANDOFF_REQUIRED, NEXT_PHASE_ALLOWED:false; этот план не активирует фазу |

## Goals / Non-Goals

**Goals:** один authoring surface на существующем редакторе, отсутствие потерь данных при round-trip, проверяемая клавиатура, совместимость с ordinary page/journal/event rich fields, честное разделение candidate extension и native parity.

**Non-Goals:** новый grid engine, graph entities для строк/ячеек, новые сетевые/RPC формы, изменение file-graph профиля, редактирование секций/columns, bulk migration и установка коммерческих зависимостей. Поддержка сохранённого legacy содержимого не означает добавление UI для создания всех legacy форм.

## Decisions

### D1. Tiptap TableKit без замены редактора

Использовать текущие публичные Tiptap/ProseMirror exports. Отдельные first-party extension/controller/controls для table actions/clipboard/selection. Альтернативы Plate/Lexical/CKEditor требуют нового адаптера и повторного доказательства существующих section/history контрактов. TanStack откладывается до отдельного режима данных. Чужие реализации не копируются и upstream Clojure не транслитерируется.

Справочная основа исследования: https://tiptap.dev/docs/editor/extensions/nodes/table и открытая лицензия репозитория. Готовый Pro Table Node не является частью выбранной зависимости. Перед PRE сверить фактически установленную версию по lockfile без автоматического upgrade.

### D2. Каноническое хранение и ограничения

Оставить schema1, row/tableHeaderRow и cell attrs header/width/colwidth/spans. Не добавлять persistent row/column UUID до появления операций сохранённых представлений. Внутренние адреса редактора: block UUID + fingerprint текущего документа + table structural path + logical row/column + inner text path/offset. Это ephemeral адреса выбора, не публичная сущность графа; после изменения структуры selection маппится через текущую editor transaction, после чужой ревизии не применяется к старой таблице.

Новые таблицы: прямоугольник до100 строк/50 колонок/5000 логических ячеек. Picker1–10 и числовые поля размеров в указанных границах; default3x3. Шаблон «Таблица» включает верхнюю шапку, «Характеристики слева» — левую, «Матрица» — обе. Если data-region отсутствует (например1x1 с обеими шапками), фокус получает первая доступная ячейка.

Новые ячейки содержат один пустой paragraph. StarterKit list nodes сохраняются существующим editor-native путём opaque round-trip: классификация KNOWN_NODE_TYPES и контракт неизвестных узлов не меняются. Для UI-produced lists добавить runtime validation в editor adapter и ограничение вновь создаваемой глубины8, не ослабляя authoritative schema. Нельзя вводить неизвестный тип как обход отсутствующего доменного представления. Старые необычные поддеревья сохраняются через атомарный readable fallback и не нормализуются при mount.

Legacy spans остаются: редактировать безопасный текст, отключать resize/row/column/range paste/reorder/header actions если команда не гарантирует сохранение сетки. Whole-table deletion доступен и обратим. Это даёт небольшой первый этап без неявного flattening объединений.

### D3. Сохранение пустой таблицы — принятое продуктовое решение

Оператор выбрал «Сохранять пустую таблицу» 2026-11-12 в этом чате. Ввести общий чистый доменный predicate структурного table-content, работающий на validated AST, без анализа ` | `, текста placeholder или CSS/DOM. UI и worker используют одну семантику; authoritative окончательное решение остаётся у worker. Predicate учитывает именно валидные table nodes в разрешённых канонических контейнерах, не угадывает `type:table` внутри произвольного opaque payload. Пустые секции/списки не получают нового исключения. Существующий meaningful metadata exception сохраняется.

Применить решение к autosave/settle/commit/Escape/leave/navigation/close. Autosave не удаляет блок; settle сохраняет пустую таблицу, повторное сохранение — no-op. Явное удаление последней таблицы делает обычный пустой лист снова кандидатом на существующее обратимое удаление. Не менять plain-text projection ради обхода settlement: search/reference semantics должны остаться прежними.

Это явная boundary repair Phase07 UI + Phase14 codec/selection dependency + Phase08 rich interchange dependency + узкий worker settlement; до production нужен новый PRE на точный scope. Ни переход фаз, ни архивирование этим решением не разрешены.

### D4. Клавиатура без конфликтов с деревом блоков

| Контекст | Клавиша/действие | Результат |
|---|---|---|
| cell, включая внутренний list | Tab / Shift+Tab | следующая/предыдущая ячейка |
| последняя cell | Tab | добавить одну строку; на лимите объяснить недоступность без частичной вставки |
| первая cell | Shift+Tab | предшествующий paragraph внутри того же graph block |
| обычный cell text | Enter / Shift+Enter | hardBreak |
| listItem | Enter | следующий item; на пустом item выход из одного уровня списка |
| listItem | labelled indent/outdent | вложенность списка, без graph commands |
| cell | labelled «Новый абзац» | следующий paragraph в той же cell |
| table | labelled «После таблицы» | следующий paragraph, без append row |
| cell | Ctrl+Enter | обычный commit/settle без добавления break |
| popup/range/menu/pass | Escape | закрыть popup → снять range → закрыть block menu → существующее завершение pass |

Plain arrows остаются текстовой навигацией в editing mode. Shift+Arrow расширяет range в cell-selection mode, не перехватывает обычное выделение текста. Добавить доступную команду «Выделить ячейку» для входа в cell-selection mode с клавиатуры. Не использовать Ctrl+Tab (отменён в существующем каталоге) и Alt+Arrow (принадлежит graph block movement). Во время composition не исполнять структурные действия. Вне таблиц никаких изменений клавиатуры.

### D5. Операции и история

Предварительный local шаг: проверить активный pass/selection, canExecute и legacy shape; не хранить selection из закрытого pass. Форматирование использует текущий inner textblock; header toggle не превращает весь документ в heading.

Последовательность эффективной структурной операции:
1. Сохранить предшествующее pending typing через существующий save queue; если save stale/rejected — действие не применять и оставить draft.
2. Применить одну валидированную editor transaction к актуальному draft; выделить history boundary до/после неё.
3. Передать полную canonical document через существующий pending carrier и semantic block.content.set/settle с operationId/revision. Без raw writes и без новых RPC.
4. Worker валидирует, применяет атомарно и публикует единственный revisioned delta; command response не создаёт вторую независимо применимую мутацию.
5. Аcknowledgement обновляет только соответствующий draft generation; более новые правки не затираются.

Одно нажатие не гарантирует одну транзакцию вместе с более ранним набранным текстом: flush предыдущего typing — отдельная логическая операция; табличное действие имеет собственный operationId. Repeated no-op actions, selection, scroll, menu open/close не коммитятся.

Локальный Undo отменяет ещё не acknowledged action; после acknowledgement shared Undo отменяет сохранённое действие, сохраняя предыдущий typing. Два pending undo не должны воскресить отменённые таблицы после позднего ack. Ошибки listeners после commit не откатывают граф.

Resize: preview не попадает в pending save. PointerUp/числовое подтверждение закрывает один gesture одним history unit, Escape отменяет. При завершении pass активный gesture сначала завершается один раз; mouse event frequency не определяет количество ревизий.

### D6. Header/reorder/layout

Независимые top/left флаги проецируются на существующие row/header cell attrs. Вставка перед первой шапкой переносит header band на новую первую строку/колонку, прежняя шапка становится обычными данными; тексты не перемещаются отдельно. Перемещение разрешено только внутри data-region; header band остаётся первым. Column widths перемещаются вместе с колонкой и согласуются по всем строкам; legacy conflicting widths не исправляются при mount.

Контролы входят в существующее editing menu, сохраняют selection при pointer/keyboard focus. Не создавать независимую панель авторитетных данных. Header scope выводится в reader/editor DOM без новых stored attrs; матричный corner служит отдельной corner header cell. Table wrapper имеет local overflow-x, main pane сохраняет запрет горизонтального scroll.

Read-to-edit: определить clicked cell + inner logical position, включить проверку document fingerprint; пустая cell имеет валидный целевой paragraph. Не чинить глобально все существующие selection offsets; разрешена только локальная table-aware ветка с regression для section/plain content.

### D7. Clipboard и rich interchange

Table-specific clipboard ownership определяется раньше article-paste. Table range copy экспортирует inert allow-listed HTML + TSV. Normal paste внутри table предпочитает HTML, иначе использует TSV-парсер с сохранением конечных пустых ячеек/строк, CRLF и строк внутри корректно quoted поля. Явный Ctrl+Shift+V/literal paste никогда не распознаёт TSV ни внутри, ни вне table; он вставляет литеральный текст в текущую text selection. Вне таблиц обычный HTML/Markdown paste остаётся прежним article path; для TSV-only source есть явное действие «Вставить таблицу из буфера». Одна завершающая строка clipboard-разделителя трактуется как terminator, дополнительные пустые записи — как строки; это покрывается отдельными fixture. Не использовать regex как семантический HTML/Markdown parser.

Внутри таблицы HTML table раскладывается по ячейкам, а не вкладывается table node. Selected range принимает только равный прямоугольник; active single cell допускает расширение справа/снизу в лимитах. Непрямоугольный TSV отклоняется, а не дополняется молча. Непрямоугольный HTML со spans не входит в новый authoring subset: объяснение, без потери источника.

Переиспользовать sanitization allow-list, добавить только валидируемые attributes/types для scoped table fragment. Удалять active markup, отклонять превышения лимитов до editor dispatch. Existing article/plain paste вне table сохраняется. Внешний Excel/Sheets CSS не обязан сохраняться полностью; поддерживаемые семантика и атрибуты зафиксированы тестами.

Rich interchange — функции на document/fragment, не новый graph import API. Pure serialization/validation в domain, semantic DOM/Markdown parsing в editor adapter; legacy packages/import-export не переопределяется. Простой table без explicit widths/typography/непредставимых attrs экспортируется в валидный GFM с separator row. Остальные новые таблицы — HTML с paragraphs/lists/headings/scopes/validated widths и typography. Существующий публичный documentToMarkdown в rich-document.ts для table ветки делегирует тому же serializer; его прямой regression обязателен, добавление нового helper без исправления старого entry point недостаточно. Reimport через тот же rich fragment path; сравнение normalized semantic AST исключает только эквивалентные default attrs, не текст/порядок/шапки.

Для opaque данных export выдаёт loss report, UI не скачивает заведомо усечённый документ молча. Полный JSON save/reload остаётся основным lossless storage, не HTML и не Markdown. Общий экспорт всей страницы через legacy plain projection не расширяется автоматически: если нужен новый page-level rich profile, это отдельное scope решение до PRE; первый этап предоставляет явную команду «Копировать таблицу» с указанными форматами.

### D8. Evidence и gate lifecycle

Не менять CURRENT_PHASE.md сейчас. Перед apply: отдельный handoff, учёт inherited dirty files и точный allow-list, frozen BASE_COMMIT, роли с честной идентичностью модели, свежий read-only PRE с fingerprint всех плановых артефактов, затем pnpm phase:pre. Review может быть отдельным свежим read-only агентом по правилам AGENTS; этот план сам себя не одобряет.

BDD blueprint хранится в bdd/rich-block-tables-stage-1.feature и не включён в активный suite до PRE. Все задачи открыты. Ни отсутствующие тесты, ни commands below не считаются выполненными.

Baseline фиксирован. docs/source-map.md уже описывает rich UI как Tessera extension и ограниченную исполнимость rich upstream oracle. Для RBT fixture хранить candidate semantic expectation и evidence:candidate-only; regression native outliner/reference fixtures запускать, где native provider доступен. Test-double comparison остаётся compatible:false. Required native gate failure/unavailability — hard stop для закрытия; переписать baseline/normalizer или выдать candidate-only за native запрещено.

## Planned file scope

Реализация только после PRE; существующие dependency phases read-only вне перечисленных repairs. Если обнаруживается дополнительный production path — сначала scope amendment и новый PRE.

Existing production files:
- packages/editor-ui/src/rich-block-editor.tsx
- packages/editor-ui/src/article-paste.ts
- packages/editor-ui/src/rich-document-adapter.ts
- packages/editor-ui/src/index.ts
- packages/domain/src/rich-document.ts
- packages/domain/src/index.ts
- packages/graph-worker/src/portable-editor-runtime.ts
- apps/web/src/main.tsx
- apps/web/src/rich-readonly-view.tsx
- apps/web/src/rich-readonly-caret.ts
- apps/web/src/keyboard-shortcuts.ts
- apps/web/src/style.css

New production files:
- packages/editor-ui/src/rich-table-extension.ts
- packages/editor-ui/src/rich-table-clipboard.ts
- packages/editor-ui/src/rich-table-controls.tsx
- packages/editor-ui/src/rich-table-selection.ts
- packages/domain/src/rich-table-content.ts
- packages/domain/src/rich-table-interchange.ts

Tests/fixtures:
- tests/bdd/features/rich-block-tables-stage-1.feature
- tests/bdd/steps/rich-block-tables-stage-1.steps.ts
- tests/unit/rich-tables.test.ts
- tests/unit/rich-table-commands.test.ts
- tests/unit/rich-table-keyboard.test.ts
- tests/unit/rich-table-clipboard.test.ts
- tests/unit/rich-table-selection.test.ts
- tests/unit/rich-table-settlement.test.ts
- tests/unit/rich-table-interchange.test.ts
- tests/contracts/rich-block-tables.test.ts
- tests/property/rich-block-tables.test.ts
- tests/e2e/rich-block-tables.spec.ts
- tests/desktop/rich-block-tables.spec.ts
- tests/parity/rich-block-tables.test.ts
- tests/fixtures/editor/rich-tables/**
- tests/fixtures/parity/rich-tables/**

Process scope: this change directory; later, and only through handoff/PRE/POST, docs/phase-control/CURRENT_PHASE.md, docs/source-map.md, docs/ARCHITECTURE.md only if an explicit recorded decision changes, and the two main specs at sync/archive. No blanket architecture-document rewrite is authorized.

## Delivery slices and estimates

| Slice | Содержание | Человеко-дни | Зависимость | CX |
|---|---|---:|---|---:|
| A | Handoff/PRE, контракты, fixtures и red tests основы | 5–8 | — | обязательная защита |
| B | Round-trip, пустая таблица, сохранение/история | 7–11 | A | 100 |
| C | Вставка/размер/шапки/форматирование/списки | 9–14 | B | 85–95 |
| D | Клавиатура, ranges, clipboard | 10–16 | C | 90–95 |
| E | Строки/колонки/reorder/resize/reader/caret | 8–13 | C; интеграция D | 85–90 |
| F | Interchange, lifecycle/Electron/accessibility/regression, POST | 11–18 | B–E | 90–100 |
| Total | Один первый этап, не шесть отдельных phase transitions | **50–80** | | |

Диапазоны — предварительная оценка труда, не обещание календарного срока, без параллельного автоматического перехода этапов. CX — экспертный прогноз для редактора заметок/сравнений, не измеренная удовлетворённость или фактическая частота; приоритеты уточняются после пользовательского пилота. Погрешность до первого red/green prototype ±40–50%. Внутри каждой slice порядок BDD → failing test/property → production → focused tests; окончательный parity/verify/POST общий, regressions запускаются по мере изменений. A не пишет все низкоуровневые тесты заранее: каждая последующая slice начинает с собственного minimal red.

## Risks / Trade-offs

- [История и autosave могут склеить действие с typing] → explicit flush/boundaries + late-ack/undo contract fixtures; не менять историю глобально.
- [Пустая1x1 удаляется, а широкая сохраняется из-за separator] → один structural predicate, независимые runtime и UI tests.
- [Clipboard конфликтует с article-paste] → один owner на событие, regression для обычной вставки и literal paste.
- [Legacy opaque/spans теряются при reserialize] → fingerprint unchanged subtree, guarded actions и readable fallback.
- [Экспорт списков сейчас теряет их] → rich fragment codec и explicit loss report; не выдавать plain page export за rich round-trip.
- [Нагрузка от5000 ячеек и variable-height lists] → acceptance benchmark100x20, bounded authoring, без преждевременной виртуализации.
- [Nested list Tab конфликтует с cell Tab] → table-first ownership, visible indent controls, актуальная shortcut help.
- [Protocol/architecture repair выходит за scope] → hard stop и новый PRE, без raw DB обхода.

## Migration Plan

1. Не менять stored documents при mount; schema1 и старые attrs остаются.
2. Добавить чистый structural-content predicate и совместимый editor UI; проверить старые sections/opaque fixtures до включения controls.
3. Развернуть только после full verification и POST; использовать существующий штатный backup, не создавать migration scripts.
4. Откат к старому бинарнику не считается безопасным для пустых таблиц: старый settlement способен удалить их при редактировании. До отката сохранить данные штатным backup/export и либо оставить исправленный predicate, либо не открывать такие документы на старой версии. Автоматический откат/удаление/flattening данных не входит в этап.

## Acceptance and completion

- Все RBT01–31 и сохранённые MODIFIED regression scenarios исполняются в BDD; unit/contract/property tests проверяют invariants, UI tests проверяют реальные keys/selection/clipboard.
- Ordinary page, journal day, event rich field; 360/1280 CSS px; zoom0.5/1/2; pointer и keyboard; пустая1x1 и matrix; web reload и isolated Electron host restart.
- Benchmark:100x20 cells, до20 слов на обычную cell и смешанные list cells на10% позиций; фиксированные host/version/seed. После20 warm-up вводов измерить100 вводов: p95 key-to-next-paint ≤100ms; table mount ≤1500ms; paste20x10 ≤1000ms. Засекать через браузерную instrumentation, хранить raw samples; gate требует отсутствие длинных зависаний и keyboard trap, бюджет нельзя менять ради PASS. Это product target, не результат уже проведённого замера.
- Reference/code literals, UUID/page/parent/descendants, one operation/revision/publication, no-op replay, local/shared undo и stale recovery подтверждены отдельно.
- Focused commands, pnpm test:bdd --tags @rich-tables-stage-1, pnpm test:e2e tests/e2e/rich-block-tables.spec.ts, pnpm test:desktop tests/desktop/rich-block-tables.spec.ts, pnpm test:parity, pnpm verify и strict OpenSpec validation проходят.
- Fresh POST, OpenSpec verify и machine phase:post обязательны; sync/archive только после всех exits. Следующий этап остаётся отключённым до отдельного handoff.
