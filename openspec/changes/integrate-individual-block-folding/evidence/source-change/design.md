# Design

## Context

Мотивация и окончательная область продукта — в `proposal.md`; контракт — в `specs/editor-ui/spec.md`.

Анализ выполнен на HEAD `21392bc4afdf76e237a80559f5a8f0eca04334ec` с уже существующими незакоммиченными изменениями. `apps/web/src/main.tsx` хранит `collapsed: Set<UUID>` и передаёт его в `treeUnder` из `journal-views.ts`: это фильтр видимости потомков. Левый `.fold` и `.child-count` переключают именно дерево. `maxBlock` и кнопка `⛶` отдельно управляют fullscreen. Эти механизмы не подходят для нового состояния собственного содержимого.

`RichBlock` монтирует `RichBlockEditor` только для активного блока. В остальных строках `RichReadonlyView` отображает canonical rich-документ React-элементами; неподдерживаемые документы получают безопасную текстовую проекцию. У read-only поверхности `onFocus` уже начинает редактирование, поэтому новая кнопка должна быть отдельным интерактивным элементом, а не обработчиком на всём read-only wrapper. `session.ts` — чистый codec локальной сессии v1 с отдельными draft/focus/tree/fullscreen полями.

Основные точки: `main.tsx` (state около строк 81, 161; session 570–641; `RichBlock` около 970), `rich-readonly-view.tsx`, `style.css`, `session.ts`. Проверки: `tests/unit/editor-ui.test.ts`, `rich-readonly-view.test.tsx`, `session-codec.test.ts`, property-проверки сессии, Playwright `working-editor.spec.ts`, `editor-menu.spec.ts`, `block-structure-keys.spec.ts`. Журнальная лента имеет собственные краткие пункты, не `RichBlock`; её отдельный дизайн не меняется. Новое поведение действует на полноценные блоки обычной страницы и страницы дня журнала в web и общей desktop UI.

## Goals / Non-Goals

**Goals:** чистая производная проекция rich-содержимого, UUID-адресованное локальное предпочтение, ширина-зависимая классификация, единая геометрия двух read-only представлений и сохранение текущей модели прохода редактирования.

**Non-Goals:** изменять дерево/`treeUnder`, worker/domain API, Markdown/Org parser, rich-схему, операции сохранения, autosave, fullscreen или оболочку приложения. Сравнительные рамки и подписи визуального прототипа служат демонстрации и не переносятся в продукт. Существующий невидимый контур просмотра и sage-контур редактирования сохраняются.

## Decisions

### 1. Отдельное локальное предпочтение по UUID

Добавить `foldedBlocks: ReadonlySet<string>` для собственного содержимого, где отсутствие UUID означает полный просмотр. Не переименовывать и не переиспользовать `collapsed`: иначе одна команда повлияет и на детей, и на текст. UUID сохраняет предпочтение при перестановке, изменении глубины и переходах; отсутствующие в live snapshot UUID фильтруются при восстановлении.

Производное представление:

| Контекст | Представление | Предпочтение |
|---|---|---|
| Редактирование или fullscreen | Полное содержимое | Не меняется |
| Просмотр, текст полностью помещается в один ряд | Весь ряд, без новой кнопки | Сохраняется, даже если пока не применяется |
| Просмотр, foldable, UUID в foldedBlocks | Однострочное превью | Свёрнуто |
| Просмотр, foldable, UUID отсутствует | Полное содержимое | Развёрнуто |

Fullscreen остаётся временным полным представлением; закрытие возвращает прежнюю настройку текста и дерева. Это предотвращает неожиданное изменение fullscreen-контракта, не добавляя новый режим окна.

### 2. Семантическая проекция без изменения документа

Небольшой pure helper в `apps/web/src/block-content-folding.ts` принимает уже проверенный rich-документ либо существующий безопасный plain fallback и возвращает first-row projection и признак дополнительных логических рядов/структурного содержимого. Обходить узлы canonical AST, не искать HTML/Markdown регулярными выражениями и не делить данные по числу символов.

Одна paragraph/heading с inline runs без `hardBreak` — один логический ряд, даже если браузер переносит его. `hardBreak`, следующий абзац (включая пустой) и внутренние контейнеры создают дополнительное содержимое. List/quote/codeBlock/table/columns/details/image/attachment и opaque containers классифицируются как структурное собственное содержимое, независимо от наличия графовых детей. Их превью — первый текстовый ряд существующей readable projection; при отсутствии текста — доступная подпись вида «Изображение»/«Вложение»/«Содержимое блока». Пустой первый абзац обычного документа не заменять следующим непустым.

Для обычного текстового ряда повторно использовать безопасное inline-rendering из `RichReadonlyView`, сохраняя уже поддерживаемые canonical marks и текст, и определить логическую позицию caret через существующий путь активации. Не генерировать сокращённый canonical document для сохранения. Превью — производные данные, не самостоятельная редактируемая копия. При ошибке проекции использовать текущий полный safe fallback без опасного DOM и без потери draft.

Отвергнуты: plain `content.split('\n')[0]` (теряет форматирование и семантику rich), CSS-only line-clamp полного complex DOM (таблицы, детали и невидимые интерактивные элементы становятся неоднозначны), сериализация превью обратно в граф (потеря содержимого).

### 3. Классификация по реальной ширине

Небольшой read-only component `block-content-view.tsx` отвечает за DOM измерение и кнопки, pure helper — только за семантику. Для единственного текстового ряда измерять неразрывную inline-проекцию с теми же font/marks и сравнивать с доступной шириной собственного текста БЕЗ места кнопки. После обнаружения overflow зарезервировать место для кнопки в compact/full row. Это исключает цикл «кнопка сделала строку длинной».

Измерительный элемент скрыт от accessibility, pointer и focus; текстовые ссылки в нём не должны создавать скрытые tab stops. `ResizeObserver` отслеживает реальную ширину строки; document/zoom/indent/font изменения инициируют повторное измерение. Полный текст использует wrap/overflow-wrap для длинных URL, не меняя документ. Не монтировать второй TipTap-редактор для измерения. Измерения не вызывают graph reload или commands; обновление классификации не меняет предпочтение пользователя. До готового измерения показывать полный безопасный ряд; после него применять сохранённое предпочтение.

### 4. Контролы и проход редактирования

Визуальная основа — принятый прототип, исправленный на own-content-only (см. `evidence/visual-prototype.html`). Один button справа в верхнем ряду: `arrow-right` для горизонтального продолжения, `chevron-down` для дополнительного собственного содержимого, `chevron-up` в полном просмотре. Шеврон сообщает направление раскрытия яснее, чем ellipsis, часто означающий меню. Ветки по-прежнему управляются существующим левым контролом; ни children count, ни `aria-controls` новой кнопки не включают детей.

Согласованное размещение МР: кнопка собственного содержимого существует только в read-only. Активация редактирования раскрывает весь блок и убирает кнопку; МР исходно скрыта. `Ctrl+Shift+P` показывает существующую sticky-полосу `.rich-toolbar` вверху блока во всю внутреннюю ширину, с текстом ниже. Повторное сочетание скрывает только МР, сохраняя полное editing surface и caret. Выход из прохода закрывает МР и восстанавливает прежнее content preference; новая кнопка снова появляется только для foldable read-only блока. CSS/layout/keymap МР не перерабатываются.

Кнопка имеет `type=button`, локализованную метку «Развернуть содержимое блока»/«Свернуть содержимое блока», `aria-expanded`, `aria-controls` собственного surface и tooltip; остаётся видимой и доступной с клавиатуры. Отделить pointer/focus путь кнопки от активации `RichBlock`, не подавляя native keyboard focus. Для compact preview резервируется ширина контролов (включая существующий fullscreen trigger), чтобы текст не перекрывал кнопки. Без внутреннего preview-scroll, без нового контура строк. Учитывать touch target, глубину, narrow layout и диапазон существующего zoom 0.5–2.

Shortcut — предложенный в прототипе `Ctrl+Shift+Space` (`event.code === 'Space'`), вне editable targets. Сначала focused content button, затем один выбранный UUID; неоднозначная multi-selection — no-op без `preventDefault`. Вставка пробелов/текстовые keymaps не меняются. `Ctrl+Shift+C` не назначается: пользователь приводил его как пример, а комбинирование с rich-контекстом и системными командами менее предсказуемо. Default зафиксирован как продуктовая мелкая настройка, не требующая изменения архитектуры.

`focusBlock` временно перекрывает folded preference, не записывая его как expanded. `onDraft`, background autosave и menu-toggle продолжают работать на одном editing DOM. Завершение прохода вызывает существующий settle; затем read-only view читает актуальный pending draft/committed document и применяет прежнее предпочтение. Если final content стал коротким — показывается полный ряд без кнопки. Само сворачивание не закрывает редактирование и не инициирует сохранение; внутри pass кнопки нет.

### 5. Сессия и отказоустойчивость

Добавить необязательное поле `foldedBlocks?: string[]` в SessionPayload v1, проверяя его на границе как массив UUID-идентификаторов с существующей дисциплиной string-array validation. Codec и filter сохраняют отсутствие необязательного поля в старых payloads, чтобы старые exact round-trip assertions оставались неизменны. Только UI интерпретирует отсутствие как эффективный пустой массив (`restored.foldedBlocks ?? []`). Некорректное поле трактуется как повреждённая сессия согласно текущему строгому codec; fallback — обычный запуск интерфейса без предпочтений. Это не graph migration и не основание стирать сохранённый граф. Ошибка записи localStorage не откатывает выбор в памяти и не блокирует редактирование.

Сохранение/read/filter сессии включает новое поле; tree `collapsed`, focus, drafts и fullscreen не меняют смысл. Предпочтение — локальное для текущего графа в существующем session-storage scope, без sync. Старое приложение игнорирует неизвестное поле и может потерять эту настройку при следующем сохранении сессии; данные блоков не затронуты.

### 6. Авторитет, операции и ревизии

Допустимая зависимость сохраняется: `apps -> graph-client -> domain services -> graph-worker -> graph-db/platform adapters`. Pure UI helpers не импортируют graph-db, workers или browser globals; browser effects входят только в UI component. Graph worker остаётся единственным владельцем изменяемого графа.

Последовательность toggle: адресовать live UUID -> изменить только local Set -> derive projection/layout -> best-effort local session save. Ноль semantic graph commands, operationId, graph revision increments и undo entries.

При реальном редактировании: существующий draft -> semantic content/settle command с текущей revision -> worker validation + atomic commit -> текущий единственный publication path -> immutable snapshot/delta -> recompute preview. Никакой второй публикации ответа и subscription. Stale revision/rejected save сохраняют текущие recovery semantics и draft; folding не исправляет конфликт и не объявляет draft сохранённым. Stale children patch по-прежнему требует reload, порядок не вычисляется из folding state.

### 7. Совместимость и явное изменение полного просмотра

Новый feature — локальное расширение L5 `TESSERA-INDIVIDUAL-BLOCK-FOLDING`, а не повторение Logseq `:block/collapsed?`. Сведения о baseline и test double см. `evidence/project-analysis.md`. Новые own-content сценарии исполняются в candidate BDD/unit/property/real-browser harness, а существующая parity suite остаётся неизменной. Отсутствующий pinned upstream browser adapter нельзя заменить PASS тест-двойника: upstream parity для новых UI сценариев отмечается unavailable.

Два MODIFIED requirement в delta явно уточняют прежнее безусловное требование всех линий/полной высоты. Их исходные regression scenarios и assertions сохраняются для expanded preference. Новые compact scenarios проверяют намеренное одно-рядное превью, отсутствие наложений и полное восстановление при раскрытии. Историческая регрессия с leftover menu/height styles не становится разрешённой.

## Risks / Trade-offs

- [Смешение дерева и текста] → отдельные state/key/button paths, независимые regression tests; short parent не получает новую кнопку.
- [Повторный focus открывает редактор при toggle] → native button вне активационного wrapper и Playwright focus assertions.
- [Complex rich/opaque содержимое] → readable безопасная проекция + label fallback; byte-for-byte и schema/property проверки не позволяют записать превью вместо документа.
- [Форматирование/zoom делает измерение неточным] → одинаковые runs/fonts, ResizeObserver, проверка различий widths и глубины, без character-count heuristics.
- [Смена прохода оставляет clipping styles] → один declarative mode, expanded regression tests с menu и children, compact layout проверяется отдельно.
- [Большая страница] → lightweight read surfaces, observer cleanup и measurement only for single-row candidates; не создавать много TipTap instances или дублировать полные rich DOM для каждого измерения.
- [Нет upstream browser oracle] → честное unavailable в evidence; не заявлять L5 parity.

## Migration Plan

1. Сейчас создать только planning artifacts и исправленный design reference; текущую активную фазу не менять.
2. На отдельном handoff активировать этот change по `docs/PHASE-QUALITY-GATES.md`, заморозить baseline/changed-file scope и выбрать честные доступные model roles. Пройти свежий read-only PRE до production edits.
3. BDD -> smallest failing unit/property/component/Playwright checks -> implementation -> focused tests -> parity -> `pnpm verify` -> OpenSpec verification -> fresh POST и exit criteria.
4. Только после PASS синхронизировать/архивировать. Следующую фазу не запускать автоматически.
5. Для отката убрать новый UI и optional session field. SQLite/RPC/rich-document rollback не нужен; существующее управление деревом продолжает работать.

## Apply checkpoint 2026-10-12

Пользователь явно согласовал совместное поведение кнопки/МР и запросил реализацию. Для изоляции от выполняемого в основной папке `update-compatible-dependencies` этот change активируется только в отдельном managed worktree на прежнем HEAD `21392bc4afdf76e237a80559f5a8f0eca04334ec`. Основная папка и её phase-control не меняются. User-directed handoff разрешает ограниченное расширение ранее реализованного редактора; предыдущие core/worker/codec фазы остаются read-only.

## PRE repair checkpoint — implementation review, 2026-10-12

Fresh read-only implementation review found empty opaque previews without identifying labels and incomplete BDD scenario mapping. Repair stays inside the existing UI/test scope: add a readable structural fallback, preserve ordinary empty first paragraphs, add permanent red regression tests, map every normative scenario to exact shipped browser assertions, and cover child pass switches, rejected pass-end saves, restored editing, button focus/priority, negative shortcut cancellation, fonts and opaque round-trip.

The original marked-row scenario accidentally promised `link` and inline `code`, which cannot exist in a valid current canonical mark set. This conflicts with the pre-existing explicit D1 in `openspec/changes/archive/2026-10-08-fix-rich-save-boundary-and-layout/design.md`: unsupported marks are disabled at their source and a link/schema extension belongs in another rich-content change. This checkpoint retains that decision and the current strict boundary; it tests preservation of supported bold/italic/highlight/style marks. No previous schema, editor extension or compatibility requirement is weakened or widened.

The initial PRE and failing implementation review remain preserved as historical evidence. A distinct fresh PRE rebooking is required before production repair. Mutable task bookkeeping is not frozen as a planning dependency; operative control is measured with the ordering rule from `docs/PHASE-QUALITY-GATES.md`. The new PRE freezes stable plan, baseline and architecture dependencies. Scope and baseline remain unchanged.

Three Linux launcher failures were caused by missing POSIX shell PATH on this Windows host. Adding the installed `D:/Program Files/Git/usr/bin` only to the test process environment makes the unmodified six-test launcher suite pass. Do not change launcher/test code or exempt the full verification gate.


### Explicit previous UI-path repair authorization

The new permanent pass-end rejection fixture exposes an existing defect in `main.tsx/settleBlock`: its catch throws a non-quiet failure before restoring the captured pending draft. This change explicitly authorizes a bounded repair in that already permitted UI path, covered by a new PRE: on failure retain the pending draft unless newer user input already occupies that UUID, restore the dirty count, remove the failed own-write claim, then propagate non-quiet errors through the existing alert/retry channel. Quiet stale/deleted cleanup retains its existing treatment. Do not modify worker/domain/codec/schema/history or graph command semantics. This repair is necessary for the normative folded-preview-after-rejection scenario, not a new graph authority.

Acceptance fixtures must use the public canonical plain-text projection when seeding `block.insert`, rather than pairing an inconsistent empty content string with a rich document. Existing tests/assertions are retained; the fixture is repaired to represent a real saved block. Compound normative requirements map to multiple exact shipped checks where appropriate (font plus zoom/depth, edited pass plus children), and explicit container, supported-mark, focus, event-cancellation and failed-pass assertions remain required before POST.


### Inert reactivation repair checkpoint

The retained 17/18 final-folding-browser.txt RED shows that activating a valid saved list triggers TipTap's automatic trailing-paragraph transaction even without a user edit. Outside-click exit then persists that normalization. The byte-for-byte assertion stays unchanged. This explicitly authorizes a bounded main.tsx RichBlock editing-pass guard in the same existing UI scope: automatic initialization transactions before a user mutation must not enqueue a draft. Real beforeinput, paste, cut, drop, supported formatting shortcuts and toolbar formatting still mark the pass changed before their transactions and continue to save. A Ctrl+Enter on an untouched pass commits the original canonical initial document rather than an editor-normalized copy; empty-leaf settle semantics remain unchanged. The pass guard resets per reactivation and must not rebuild the editor, change focus or menu geometry. Pending restored/user drafts remain visible and recoverable. Add permanent browser assertions for untouched outside-click and explicit confirmation, and verify an actual list edit remains saveable. Worker/domain/editor-core/schema stay read-only. Preserve the previous repair PRE report, book a fresh independent PRE, and rerun affected tests and final gates before POST.
