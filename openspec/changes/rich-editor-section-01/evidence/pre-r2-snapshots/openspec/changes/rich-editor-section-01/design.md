# Design

## Context

См. proposal.md для мотивации и реестра. Дизайн нужен из-за подключения новой зависимости, общей границы Tiptap/канонический JSON и взаимодействия с сохранением/фокусом.

Наблюдения по текущему дереву:
- `packages/editor-ui/src/rich-block-editor.tsx`: Tiptap 3.31.4, EnterAsHardBreak priority 1001, Ctrl+Enter завершает проход; Details отсутствует.
- `packages/domain/src/rich-document.ts`: узлы секции уже известны; title содержит inlineContent, тело принимает paragraph/heading и opaque. `attrs.open` разрешён; структурная схема parts допускает legacy-формы шире пары title/body. Это не основание ужесточить доменную схему в UI-change.
- `apps/web/src/rich-readonly-view.tsx`: HTML details показывается, но сохранённое open игнорируется.
- `apps/web/src/main.tsx`: shared RichBlock, editor toolbar, mutationIntent и очередь draft/settle. Обработчик активации read-поверхности требует исключить disclosure-контролы.
- `tests/unit/rich-sections.test.ts`, `rich-document-schema.test.ts`, `rich-roundtrip.test.ts`, `rich-export.test.ts`: существующая поддержка codec; это регрессионная база, не доказательство готового UI.

## Goals / Non-Goals

**Goals:** сквозной цикл RES01-01…18 и RES04-01…13; одинаковое редактирование на общей rich-поверхности; раскрытие без графовой мутации; изменение стиля только у цели каретки из существующего верхнего меню блока, сохранение независимых стилей секций и позиции ввода.

**Non-Goals:** фичи 02/03/05…15, таблицы/колонки внутри секции как новый поддерживаемый формат, идентификаторы/ссылки секции, изменение Datalog/RPC envelope/DB, новая authority, перенос раскрытия между mounts, новый формат Markdown/Org, массовое форматирование блока/всех секций. Перемещение по Heading N не смешивается с явным контейнером.

## Decisions

### D1 — Совместимый Tiptap extension и небольшой адаптер

Подключить `@tiptap/extension-details` той же точной версии, что установленные пакеты Tiptap. Сначала проверить наличие и peerDependencies: несовместимость/недоступность — стоп, а не скрытый upgrade всего стека. Registry evidence подтвердило 3.31.4 и peer `@tiptap/extension-text-style@3.31.4`; его добавить той же точной версии в уже разрешённые package.json/lockfile без регистрации новых formatting commands. Подключить Details, DetailsSummary и DetailsContent; адаптировать summary под уже допустимые inline marks/hardBreak и ограничить UI создаваемого body канонически допустимыми типами. Перед пользовательской мутацией проверить полученный canonical payload; недопустимую мутацию отвергнуть целиком с объяснением. Не отбрасывать части пасты молча.

Альтернативы: собственный редактор contenteditable создаёт лишнюю модель selection/history; BlockNote/Plate требуют замены стека. Нативный details подходит read-only, но сам не решает документные команды.

### D2 — Вставка без неявного преобразования текста

«Вставить секцию» в существующем меню редактора вставляет контейнер после текущего top-level paragraph/heading при collapsed caret. Не выполнять стандартное wrap текущего содержимого: это фича 02. Новая секция имеет empty summary и body с empty paragraph; placeholder «Заголовок секции»/«Текст секции» — только оформление. При последней секции добавить пустой trailing paragraph, не имеющий видимого текста. Направить фокус в summary. Создание nested/table/column и непустое выделение недоступны с объяснением.

«Убрать секцию» разворачивает оболочку в title-as-paragraph для обычного title либо title-as-heading того же Hn и исходные body nodes; пустой title не создаёт абзац. Это безопасный путь удаления секции; отдельное «Удалить вместе с текстом» не вводится. Для legacy формы, которую нельзя отредактировать без нормализации, показать безопасную читаемую atomic-проекцию и сохранить исходное дерево. Никаких JSON->innerHTML и исполнения произвольной разметки.

### D3 — Локальное раскрытие и старый open

Использовать неперсистентный disclosure (`persist:false` и/или scoped node view/plugin); тестом доказать отсутствие documentChanged, onDraft и mutationIntent от toggle. Старый `attrs.open` — seed видимости при mount, остающийся byte-equivalent в canonical JSON. Новая секция открывается через локальное состояние, не запись `open:true`. Состояние живёт только в конкретном mounted редакторе; PM transaction mapping сохраняет его при текстовых вставках перед секцией. Для read-only — собственный mounted details. Гарантии между mounts отложены в 05: durable section UUID и localStorage сейчас не вводятся.

Toggle control отдельно от editable summary; кнопка имеет accessible name и expanded state. Read-view события toggle не всплывают до начала editing pass. Закрывая focused body, сначала переместить focus в disclosure control. Не блокировать клавиатурную активацию native control обработчиком EnterAsHardBreak. Для текста Enter/Shift+Enter остаются hardBreak; Ctrl+Enter не вставляет символы. Backspace/Delete у границ не вызывают неявный unwrap или graph merge. Явный unwrap и undo работают и с закрытой секцией.

### D4 — Поток данных и транзакций

`apps -> editor-ui (локальный draft) -> graph-client -> semantic block.content.set / settle -> worker validation -> authoritative atomic commit -> immutable revisioned subscription`.

1. Пользовательская document-команда меняет draft одной editor-транзакцией, без raw graph writes.
2. На общей границе применяется существующий editorDocumentToCanonical; queue получает полный валидный документ и производную text projection.
3. Existing save queue отправляет revision-aware semantic command с одним operationId для принятого batch.
4. Worker валидирует и сохраняет document/text/references атомарно, один revision; command-response не применяет второй delta.
5. Подтверждение обновляет save status; повтор уже принятого содержимого не создаёт commit. Toggle вообще не входит в этот поток.
6. Rejected/stale response оставляет draft; reload получает новое авторитетное состояние, существующий явный retry не затирает чужую правку автоматически.

Не создавать отдельный графовый узел на title/body. Существующее правило пустого leaf применяется к пустым секциям; структурный placeholder не служит обходом удаления. Undo dirty editor-команды использует editor history, после committed операции — существующий shared undo; это разные стадии одного потока, не две authority.

### D5 — Границы scope и фаз

Планируемый allowlist production:
- `packages/editor-ui/src/rich-block-editor.tsx`
- `packages/editor-ui/src/index.ts` (публичный export scoped section/style APIs; apps не импортируют private src)
- `packages/editor-ui/src/rich-section-extension.ts` (новый scoped extension/guards)
- `packages/editor-ui/src/rich-section-style.ts` (контекстная команда/selection bookmark; без graph authority)
- `packages/editor-ui/package.json`
- `packages/domain/src/rich-document.ts` (только D7: summary level schema/types/codec и проверка lossless; без общего изменения heading/fontSize контракта)
- `apps/web/src/main.tsx`
- `apps/web/src/rich-readonly-view.tsx`
- `apps/web/src/style.css`
- `pnpm-lock.yaml` (только совместимая Details dependency)

Тесты: пути в tdd.md и tasks.md. Процесс: этот change, `docs/phase-control/CURRENT_PHASE.md` только на отдельном handoff, `docs/source-map.md` только если реально добавлена upstream source mapping. Глобальные architecture docs меняются только при явном новом решении, которого здесь не требуется.

Явное решение D7 расширяет первоначальный UI-only scope на один файл codec фазы14. Это планируемое изменение основано на запросе пользователя сохранить Hn у каждой секции; принять production-изменение можно только после fresh PRE, покрывающего D7 и schema/rollback. Graph-worker/client/db, parser, RPC envelope, baseline, oracle и старые test expectations остаются read-only. Остальной codec, включая общий paragraph/heading и plain-text offset контракт, также read-only. Любое расширение сверх D7 требует stop, отдельного решения и нового PRE.

Первоначальное планирование не переключало CURRENT_PHASE. Последующий явный запрос пользователя на свежий PRE и реализацию разрешает handoff этого change: control находится в PLANNING, исходный control и inherited dirty fingerprints заморожены в evidence (отдельное supplement фиксирует пропущенные Git Windows long paths). До machine PRE PASS production запрещён. Модели записаны честно; независимый reviewer выполняется в новом read-only контексте по docs/PHASE-QUALITY-GATES.md.

### D6 — Проверяемая совместимость и доказательства

Baseline Logseq: `be800f171172c259d4dd942346e4d247a0783738`. Новый UX квалифицируется `TESSERA-RICH-EDITOR-SECTION-01` и `TESSERA-RICH-EDITOR-SECTION-04`, не native parity. Candidate-contract хранит секционную форму, независимые styles/save/local toggle; отдельный upstream differential сравнивает существующие обсерваблы: UUID, parent/page/order, content update atomicity и undo. Не подставлять JSON details в upstream и не ожидать совпадения нового синтаксиса.

Использовать существующий исполняемый oracle и provenance; если он недоступен, exit остаётся непрошедшим, fixture-provider не получает статус native PASS. Прежние editor/outliner/reference/import-export parity tests остаются неизменными. Не добавлять отсутствующий в upstream section UX к обязательному равенству значений.

PRE R1 уточнение: существующие nbb fixtures не реализуют native worker undo. Для этого change разрешён один самостоятельно написанный test-only adapter `tests/fixtures/parity/rich-editor-section/native_oracle.cljs` и его fixture/config в той же директории, плюс уже названный `tests/parity/rich-editor-section-invariants.test.ts`. Он использует pinned native `logseq.outliner.core/save-block!`, `frontend.worker.undo-redo/undo` и настоящий `frontend.worker.sync.apply-txs/apply-history-action!` с worker/client-op SQLite test setup. Upstream implementation не копируется; вручную инвертированный d/transact не называется undo.

Адаптер компилируется штатным ClojureScript/Shadow runtime против неизменённых pinned sources; output/cache живут только в ignored `.reference/section-native-oracle` или штатном reference build. Existing runner, generic oracle protocol и старые fixtures остаются read-only. До нового PRE требуется feasibility evidence реальной загрузки/исполнения native undo, включая input/source hashes; отсутствие такого evidence не заменяется обещанием будущего запуска. ClojureTools уже имеется на host; системный Java truststore `Windows-ROOT` разрешает загрузку pinned compiler dependencies без отключения TLS или правок глобальных сертификатов.

Native и candidate получают одинаковый seed/content-update сценарий. Сравниваются UUID/text/parent/page, нормализованный sibling order, snapshot после фактического undo и commit observations. Непрозрачные order token bytes между провайдерами не приравниваются: каждый provider отдельно обязан доказать сохранение своих исходных order tokens при update/undo. Эти projection правила описаны до RED; данные native ответа не подгоняются под candidate.

### D7 — Явное cross-phase решение: индивидуальный семантический уровень summary

Запрос пользователя от 2026-11-04 включает 04 в planning package 01. В текущей strict schema у `detailsSummary` нет attrs: одного CSS-класса редактора недостаточно для save/reload. Разрешается узкое additive-изменение `detailsSummary.attrs?: {level?: 1|2|3|4|5|6}` и соответствующего TypeScript-типа. Отсутствующий level/отсутствующие attrs означают обычный текст; UI-значение «Обычный текст» удаляет level, а не сохраняет ноль. Другие/невалидные attrs не принимаются. Legacy summary content и permissive legacy parts не ужесточаются; backfill и повышение schema version не требуются.

Уровень хранится у каждого summary отдельно. Tiptap summary остаётся существующим текстовым узлом, а его node view/read view отображают обычный текст или семантический Hn внутри disclosure title. Адаптер сохраняет summary level без вывода из fontSize. Его plain-text/reference projection не меняется от выбора Hn. Для body и обычного текста вне секций используется существующее paragraph/heading представление и headingFontSizes, без глобального перепроектирования codec. При выборе Hn у текущего heading согласовать editor level и существующий производный fontSize только у этой цели; нельзя оставлять старый размер, который восстановит неверный уровень. Inline marks, link targets, alignment, текст и hardBreak сохраняются. Выбор обычного текста снимает heading-структуру и её производный размер у цели.

При unwrap styled title преобразуется в обычный canonical heading того же уровня через существующий mapping. JSON round-trip и чтение/редактирование обязаны хранить уровень; HTML/Markdown lossless-export этой фичей не объявляется. Альтернатива «общий style на details или весь graph block» отвергнута, поскольку изменяет соседние секции и не соответствует кареточной команде. Сохранение уровня только в renderer отвергнуто: это потеря пользовательского форматирования после перезапуска.

### D8 — Одно меню, цель по логической строке и bookmark

В существующей панели «Меню редактирования» вверху блока добавить/согласовать один selector «Стиль строки»: обычный текст и Heading1…6. Не создавать вторую панель, селекторы у каждой секции или глобальный section style. Старые H1/H2 controls не остаются конкурирующим способом задавать другой scope: при сохранении их совместимых shortcuts они вызывают ту же контекстную команду.

PRE R1 обнаружил конфликт с blanket-focus правилом основного editor-ui spec. В delta полностью приведён MODIFIED requirement “The shown menu is an integral element of the edited block”: `TESSERA-FOCUSABLE-RICH-MENU` разрешает DOM focus только у labelled keyboard-accessible controls с сохранением pass/bookmark. Background mousedown по-прежнему сохраняет text DOM focus; геометрические сценарии и Escape сохранены полностью. Native select должен получать pointer/keyboard события вместо родительского blanket preventDefault; это узкая поправка в уже разрешённом main.tsx, не второй editor authority.

Единица форматирования («строка» в макете) — текущий rich-text paragraph, heading или summary. Автоматический перенос по ширине и inline hardBreak не создают отдельный target; Enter/Shift+Enter не меняются. Содержимое section состоит из самостоятельных paragraph/heading targets; выбор Heading3 в одном из них не меняет остальные. Это не неявное оборачивание текста, не создание графовых блоков и не преобразование heading в новую секцию. Multi-target selection, opaque/nontext target, отсутствие валидной позиции, readonly или завершённый editing pass отключают selector с причиной; применять к последней цели из другого контекста запрещено.

До ухода DOM-фокуса в menu сохранить `(blockUUID, editingPass, logical target path, anchor/head offsets)` плюс PM selection bookmark; все позиции маппятся через текущие editor transactions. На подтверждении проверить тот же живой editing pass, разрешить mapped target и применить изменение только к нему одной document-транзакцией. Сохранить направление/границы выделения внутри одного target и каретку; вернуть фокус в текст. Устаревший/unmappable bookmark даёт disabled/no-op, не fallback на первую строку. Напрямую заменять DOM-элемент как в демонстрационном макете production-редактору не требуется.

На pointer/keyboard/selection updates selector читает фактический стиль цели. Эта синхронизация — только presentation: не onDraft, graph revision, updatedAt или undo. Повтор выбора уже действующего стиля — no-op. Настройка секции A не наследуется новой секцией B: новый summary обычный. Изменение стиля title не открывает/не закрывает секцию и не меняет стили body.

### D9 — Регрессия подтверждения состояния не сбрасывает каретку

При работе над макетом воспроизведён дефект: после смены стиля возврат подтверждённого локального состояния заново создавал текстовые элементы и ставил каретку в начало. В production эквивалентный риск — autosave echo/snapshot rebuild. На одинаковое подтверждённое содержимое не пересоздавать editor/selection; на реальный новый snapshot использовать revision-aware existing flow и mapped bookmark, учитывая более новую ручную установку курсора. Не копировать в продукт host API или JSON signature из макета: они относятся только к демонстрации. Постоянный regression case: каретка в `Alpha |Beta Gamma`, выбрать H2, после acknowledgement ввести X → `Alpha XBeta Gamma`, соседние строки byte-equivalent.

## Risks / Trade-offs

- [Enter/Backspace extension перехватывает клавиши] → RES01-14…16 в реальном Chromium и Electron; отдельно text target и control target.
- [Autosave echo пересоздаёт editor/каретку] → D8/D9; проверять точное продолжение ввода после выбора стиля, ack и нового ручного перемещения курсора.
- [Selector захватывает весь block/все sections] → RES04-02…04 с независимыми title/body targets и assertions на каждый нетронутый subtree.
- [Старый строгий codec отвергает новый summary level] → additive validation до UI, старые fixtures неизменны, codec остаётся при rollback UI.
- [Legacy parts/opaque теряются в Tiptap] → lossless round-trip fixture, atomic fallback вместо деструктивной нормализации.
- [Неподдерживаемая таблица попадает в body] → недоступное действие или атомарный отказ paste с сохранением исходного draft; не расширять доменную схему.
- [Read-only mousedown начинает редактирование] → выделенный тест чтения и scoped event guard.
- [Markdown не сохраняет оболочку] → фича 07 остаётся самостоятельной, JSON-round-trip обязателен уже сейчас; не менять экспорт в этом scope.

## Migration Plan

1. Получить новый PRE на расширенный scope 01+04 и D7; зафиксировать schema/selection RED до соответствующих production edits.
2. Сначала развернуть backward-compatible codec для optional summary level, затем совместимые UI dependency/commands. Не менять schema version/SQL/старые документы; `attrs.open` не мигрировать.
3. Проверить old fixtures и save/reload/restart title H1…H6, independent body styles, undo и caret после ack. Невалидный level не создаёт частичной записи.
4. Rollback UI оставляет расширенный codec и readable styled summaries. Старый строгий codec не считается совместимым writer новых документов: полный binary rollback требует восстановления предшествующего backup либо отдельно согласованного преобразования; молча выкидывать level запрещено.

## Visual reference

Доработанный макет: одна верхняя панель «Меню редактирования», selector текущей строки, независимые title/body styles; обычный title и H1/H2/H3 показываются как варианты, H4…H6 доступны в selector. Пользователь явно попросил включить эти решения в SDD+BDD+TDD. Поэтому 04 входит в текущий planning package вместе с01. Смена демонстрационного варианта не является глобальной командой редактора; макет и его browser PASS не заменяют продуктовые RED/GREEN, parity или PRE/POST.
