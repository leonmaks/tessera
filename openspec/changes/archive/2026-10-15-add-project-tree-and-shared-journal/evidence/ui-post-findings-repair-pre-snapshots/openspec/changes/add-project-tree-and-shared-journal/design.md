# SDD — общий граф, дерево проектов и журналы

## Context

Мотивация и границы — в `proposal.md`; наблюдаемое поведение — в `specs/project-journals/spec.md`. Это предлагаемая конструкция следующего change, не описание уже работающего project domain.

Изученная основа на `ff007f5`:

| Реализовано | Следствие для решения |
|---|---|
| `workspace-activity-bar.tsx`, static descriptors в `workspace-sections.ts` | Сохраняем три раздела и общий committed context; заменяем unavailable Projects реальным provider. Текущая ready-проекция — плоский список, её private contract потребуется расширить. |
| `workspace-navigation.ts`, `router.ts`, save-before-transition в `main.tsx` | Все новые ссылки и переходы проходят через этот coordinator, включая Back/Forward и закрытие desktop. |
| `editor-protocol.ts`: snapshot содержит страницы/блоки/revision, но не project/event properties и не graphId | Не приписываем snapshot отсутствующие поля. Метаданные запрашиваются отдельной валидируемой read-проекцией того же worker; legacy reply сохраняется. |
| `createEditorRuntime` владеет одним DB handle и serial queue | Сервис проектов получает порты этой authority. Нельзя вызывать `createPropertyTaskJournalWorker(path)` как вторую authority для того же файла. |
| `query-service.ts` поддерживает Datalog/pull через fresh graph facts | Представления строятся worker-side запросами и валидируемой нормализацией результата; произвольная JS-фильтрация UI не становится публичным query contract. |
| `semantic-services.ts` умеет typed properties/classes/tasks, но its property-many setter только добавляет значения и не является complete membership replace | Link/unlink требуют точных validated additions/retractions. Нельзя имитировать удаление многозначной связи существующим append setter. |
| Outliner `createPage`, `insertBlock`, `moveBlocks` сами коммитят; undo хранит outliner before/after, не произвольные property facts | Нужен ограниченный prepare/composite механизм и единая история. Последовательность «create page → set class → set properties» нарушила бы атомарность. |
| `executePageCreate` возвращает существующую страницу при совпадении имени | Для двух встреч с одинаковым названием нужен самостоятельный create-command с explicit identity, а не обычный title lookup. |
| Session v1 хранит `drafts`, `filterSession` оставляет только live block UUID | Нужны validated pending creation intents в том же carrier; иначе текст до первого ACK будет потерян при reload. |
| Общий feed сейчас считает только физические day pages с собственными блоками | Новый read объединяет legacy daily content и события по датам, сохраняя обе сущности и не добавляя alias-блоки. |

Используем действительные package/tsconfig versions из репозитория; строка TypeScript 5.9 в OpenSpec context не переопределяет установленную TypeScript 6.0.3.

## Goals / Non-Goals

**Goals:** единые UUID и текст во всех проекциях; ввод без подготовки; явные отношения; одна транзакция на доменную операцию; совместимый редактор и truthful recovery; ограниченный reusable механизм relations/views.

**Non-Goals:** менять все сущности Logseq на новую модель, поддерживать file-графы, делать произвольный plugin SDK или вторую БД. Весь перечень продуктовых исключений — в proposal. Universal field shell не превращает typed property в rich-text строку.

## Decisions

### D0. Operator-approved prerequisite lifecycle

On 2026-10-14 the operator approved three independent prerequisite changes after PRE FAIL: `add-project-journal-composition` (02), `add-project-journal-domain` (04), `add-project-journal-runtime` (06). This umbrella owns UI/overall acceptance (07). Each prerequisite has its own reviewed handoff, exact frozen scope, PRE/POST, full verification and truthful independent archive; this umbrella is not archived at intermediate closure. No next phase starts automatically. All original 60 declarations/71 examples remain required.

The current structural PLANNING control is replaced only by its own new admitted carrier. The original umbrella FAIL and original frozen plans are preserved. Pending runtime-port tests are byte-preserved under the runtime plan and activate at that owning checkpoint; no test is weakened or represented as GREEN. A concrete structural contract and native oracle scope are now in the composition carrier. Earlier prerequisite architecture/source and reports are read-only except explicitly scoped repairs with fresh PRE. Models are honestly recorded; implementer never labels its own examination an independent approval.

### D1. Каноническая сущность события — страница

Встреча, задача, заметка — обычные UUID-страницы с типизированными classes/properties. Их тексты — существующие outliner-блоки, принадлежащие этой странице. Это даёт пространство для заметок/протокола и сохраняет штатное редактирование, refs, выбор блоков и export. Событие не является отдельным набором rich JSON вне графа.

Рассмотрено событие как корневой блок дня: оно привязало бы весь lifecycle к физическому day page и осложнило несколько полей/проектов и empty-day cleanup. Рассмотрены копии события под каждым проектом: они нарушают identity и требуют синхронизации текста. Выбран page-container, а дата и принадлежность — отношения.

У проектов, инициатив и групп тоже обычные страницы. Имя проекта — stored page title с текущей общей case-insensitive uniqueness; совпадение с пользовательской страницей отклоняется, не превращает её в проект. Name adoption и duplicate project names в разных ветках — отдельное последующее решение.

У события человекочитаемый `displayTitle` может повторяться. Stored ordinary-page title получает первый свободный читаемый вариант: `Обсудить CRM`, `Обсудить CRM (2)`, `Обсудить CRM (3)`; выбор выполняет worker внутри serialized preparation, не title lookup с reuse чужой страницы. DisplayTitle ограничен 250, canonical title — 300 символами. Default capture label — «Встреча», «Задача» или «Заметка»; дата/время показываются отдельными полями. UUID не включается в пользовательское название. Карточки/журналы показывают displayTitle, База знаний сохраняет verbatim отображение stored ordinary titles. Rename события меняет оба значения одним semantic command; неизменный displayTitle не запускает перенумерацию. Обычный `page.rename` для event subtype должен направлять пользователя к semantic title edit, а не создавать расходящиеся поля. Читаемый suffix сохраняет существующую page-title lookup semantics без нового alias namespace.

### D2. Три независимые структуры внутри одного графа

1. **Outliner content:** block → structural parent/page/order. Один parent, opaque sortable token, subtree move сохраняет UUID и descendants.
2. **Project hierarchy:** ProjectNode → typed `parentProjectNode`, at most one; group/project/initiative могут быть родителями. Цикл запрещён. `projectOrder` назначает domain order port; UI передаёт смысл «после X / в конец G», не токен.
3. **Association:** JournalEvent → `projects[]` node references, cardinality many. Цель — Project/Initiative; Group — только организация. Такое ребро не становится outliner parent.

«Проекты» — virtual catalog root. «Журнал» под P — view descriptor `{kind:project-journal, projectUuid:P}`, с view key, а не выдуманным UUID persisted page. Пользователь видит страницу журнала и может открывать её по адресу; данные журнала — query над отношениями. Стабильный адрес журнала не требует создания пустой storage page при каждом открытии.

Общий движок — существующий EAV/transactions/query/outliner плюс закрытый registry типов отношений и view descriptors. Разные деревья — projections; физические разные графы допускаются существующим runtime, но этот change связывает сущности только внутри открытого графа. Registry internal, неизменяемый; public plugins появятся отдельно.

```mermaid
flowchart LR
  G[Группа: Продукты] -->|project parent| A[Проект A: CRM]
  G -->|project parent| B[Инициатива B: Аналитика]
  E[Встреча E: один UUID] -->|project reference| A
  E -->|project reference| B
  E -->|content ownership| N[Заметки: блок N]
  E -->|content ownership| M[Протокол: блок M]
  J[Общий журнал: дата D] -.query.-> E
  JA[Журнал A] -.query.-> E
  JB[Журнал B] -.query.-> E
  K[База знаний: страница E] -.same page.-> E
```

### D3. Typed schema и один источник значений

Schema entities имеют durable UUID. Их identities/version и bindings фиксирует domain registry; reserved identities проверяются на kind/type/cardinality. Похожие имена чужих properties не означают совместимость. Bootstrap project/event definitions входит в первую явную мутацию и выполняется один раз атомарно.

| Facet | Значение / cardinality | Authority |
|---|---|---|
| ProjectNode kind | group / initiative / project, one | assigned class, не substring в title |
| ProjectNode parent/order | live node ref / opaque order, one | typed relation + domain order port |
| Event kind | note / meeting / task, one | assigned event subtype |
| Event displayTitle | text, one | typed property; canonical page title derived при mutation |
| Event recordingDate | valid ISO date, one | typed property, не дата из имени страницы |
| Event localTime | HH:mm, optional one | буквальное локальное время выбранного дня |
| Event projects | live Project/Initiative refs, many | typed property, unique UUID set |
| Meeting participants | live ordinary-page refs, many | typed property; labels берутся из текущих page titles |
| Field role | notes / minutes, one | typed property на field root block |
| Task fields | status/scheduled/deadline/repeat | существующие `:task/*` semantics, не event-specific копия |

Task field descriptors отображают system task bindings; нельзя сохранять одновременно `event.status` и `:task/status` и выбирать одну по очереди. До реализации bridge к общей worker authority проверяется контрактом и real parity. In-memory services из `packages/properties`/`packages/tasks` полезны как behavioral reference, но их Maps не становятся production authority.

Kind определяется единственным direct reserved subtype class; пользовательские дополнительные tags/classes допустимы и не переопределяют kind через название или наследование. Generic property/class mutations для reserved feature fields проходят те же validators/semantic dispatcher либо отклоняются с указанием соответствующей операции. Нельзя обойти tree/membership/kind constraints через второй общий setter. Existing user properties и class DAG semantics вне этих новых reserved bindings остаются прежними.

Typed дата validates calendar semantics, в том числе leap years; regex формы недостаточно. RecordingDate задаётся выбранной датой журнала, по умолчанию local today на момент открытия capture, и дальше изменяется только явным edit. LocalTime не переводится через UTC; timed/calendar integration с зоной/instant не входит в эту итерацию.

### D4. Journal queries и роли дат

Предлагаемые validated read APIs, backed by Datalog/pull:

- `workspace.projects.tree` — live typed nodes, parent/order, revision;
- `workspace.journal` — scope `all | project(uuid, includeDescendants)`, date range, kind, withoutProject, bounded rows;
- `workspace.event` — event properties, typed field descriptors, canonical content UUID references;
- `workspace.identity` — authoritative graph identity/capabilities, см. D7.

Legacy `EditorSnapshot` остаётся прежним. Query DTO не включает отдельную editable копию rich document: renderer берёт блоки по UUID из текущего immutable snapshot либо из валидируемого canonical block resource того же worker. Read normalization группирует rows, не становится отдельной публичной JS query language.

Worker reads сериализуются с commands, возвращают coherent `{graphId, revision, scope, ...}`. graphId вводится из реальной runtime identity, не вычисляется React. Projection cache derived, read-only; publication command+subscription не применяется дважды. Если query revision новее editor snapshot, client reload и повторный согласованный read; старый revision/generation/scope не публикуется. Navigator/main получают один prepared committed context: DTO и reference на immutable editor snapshot того же revision. Нельзя отрисовать новый content snapshot с metadata старого revision. До согласования следующего tuple сохраняется last good context с loading/error state; open draft при этом остаётся в своей единственной editor session. Cache хранит ограниченные read-only references, не mutable копии графа. Late provider results отменяются существующим controller.

Для Meeting/Note: одна строка `(eventUuid, recordingDate)` с ролью Recorded. Для Task: объединение recordingDate, scheduled, deadline с ролями Recorded/Start/Due. Дедупликация по `(eventUuid,date)`; одинаковые даты объединяют roles. Все project links отображаются chips, а не размножают rows. Sort: date descending; timed entries по localTime ascending, untimed после timed; далее event UUID. Текущий feed newest-first сохраняется. Задачи будущих дат видны как план, без редактирования recordingDate при изменении scheduled/deadline.

Direct project associations — default; rollup descendants включается явным checkbox. «Без проекта» доступно в общем журнале, это выборка отсутствия связей, не persisted folder/class. Empty/error/limit states различимы. Query limits не обрезают ответ молча; paging — worker-owned validated cursor bound to revision/scope, либо ограниченная ошибка в первой поставке. Для первой поставки выбран bounded range+limit с явной ошибкой и предложением сузить даты; opaque paging пока не обещается.

На дате D объединяются `legacyDayUuid?:UUID`, legacy block references и event rows. Если physical day page отсутствует, дата остаётся view key D; это не fake journal UUID. Открытие existing legacy day сохраняет его identity. Explicit `journal.open` продолжает прежнюю семантику; passive event listing не вызывает его. Удаление пустого physical day затрагивает только его собственное content tree; event pages вне него остаются в date projection.

### D5. Card и универсальные блоки в текущем UI

```text
верхняя панель: прежние controls и статус сохранения
rail       navigator                     main
Журнал     Проекты                        CRM / Журнал
Проекты    ▾ Продукты                     [Все] [Встречи] [Задачи] [Заметки]
База       ▾ CRM  [Проект]                 [период] [Включить дочерние проекты]
знаний       Журнал                       19.03.2031
           ▾ Аналитика [Инициатива]        10:30  Встреча · Обсудить CRM
             Журнал                             CRM · Аналитика
                                         Задача · Подготовить концепцию [Начало]
```

Клик по событию открывает карточку в этой main pane; breadcrumbs содержат ссылки к текущему project и его journal. В общем журнале breadcrumbs принадлежат общему журналу; content UUID те же. Обзор проекта содержит имя, тип, editable description blocks и переход в Журнал. Tree reparent — через «Переместить…» и выбор parent; drag-and-drop в первой поставке не нужен.

Раскрытый выбранный Journal показывает в навигаторе virtual date groups и event references из той же scoped query, что main list. Они имеют view keys `(projectUuid,date,eventUuid)` и ссылаются на E; это не новые graph UUID или outliner children. Другие журналы загружаются при выборе, с revision/generation проверкой; unlimited eager loading всех project journals не требуется. Удаление association называется «Убрать из проекта» и не выглядит как удаление общей записи.

Universal field shell: label, type, summary, disclosure, validation/pending state. Structured editors — date/time, multi-reference chips, task controls. Rich fields — настоящий outliner, не serialized rich form value. Meeting: title/date/time/projects/participants, Notes, Minutes. Task: title/recorded/projects/task fields, Notes. Note: title/date/projects, Notes. Создание Person domain не нужно: participant selector адресует существующие ordinary pages; после её rename label меняется по reference. Inline contact creation и email outside scope.

Notes/Minutes — field root blocks с non-empty labels, typed role и content descendants. В карточке label не editing body. Empty editable descendants удаляются прежним settle; сам page-container события не исчезает. Field discovery — по role и structural membership, не по тексту заголовка. Generic structural edits не должны скрывать оставшийся контент: отсутствующий/неизвестный field role даёт доступный raw page fallback, не молчаливое discard. Promotion Note → Meeting/Task сохраняет existing Notes root/descendants и добавляет поля; другие conversions отклоняются до отдельной loss policy.

Capture разворачивает Notes и ставит caret в body. При обычном чтении сохраняются disclosure preferences; новые Minutes по умолчанию collapsed. Collapse field использует **tree disclosure** field root, а leaf own-content folding — действующий независимый механизм `block-content-folding`. Их нельзя смешивать: own-content fold сохраняет descendants. Menu, focus/caret, max-block exit, shortcuts и independent scroll остаются существующими.

Для одного E:

| Представление | Видимая строка | Редактируемый target |
|---|---|---|
| Общий журнал | дата, время, kind, title, projects | E / Notes block N / Minutes block M |
| Журнал CRM | то же + scope CRM | E / N / M |
| Журнал Аналитика | то же + scope Аналитика | E / N / M |
| База знаний | ordinary page E с stored title | тот же E и его content tree |
| Task journal dates | Recorded/Start/Due | один task E, не три задачи |

Правый toggle остаётся disabled; никаких новых пустых колонок. Narrow overlay, zoom/resizer, tooltip click semantics и global sidebar visibility наследуются от activity-bar delivery. Поиск Projects становится доступным для live provider, запрос выполняется в current project tree/journal scope; hidden Knowledge search не используется.

### D6. Semantic commands и атомарная композиция

Предлагаемые команды — names обсуждаемого internal editor contract; HTTP/RPC получает только validated semantic payload, ни assertion arrays, ни произвольный SQL:

| Intent | Proposed command | Один commit меняет |
|---|---|---|
| Создать группу/инициативу/проект | `project.create` | page, type, parent/order, при необходимости schema |
| Имя / parent / promotion | `project.rename`, `project.reparent`, `project.promote` | соответствующие facts, whole operation history |
| Первое создание события | `event.capture.create` | page, classes, typed metadata, field roots/body UUID seeds, receipt |
| Связать / отвязать | `event.project.add`, `event.project.remove` | одно exact membership; duplicate add/remove absent — no-op |
| Новая тема из карточки | `event.project.create-and-link` | новый project page + typed relation в одном commit |
| Свойства / название | `event.metadata.set`, `event.title.set` | validated typed values / displayTitle + stored title |
| Состояние/даты задачи | `event.task.set`, `event.task.complete` | existing task facets through shared authority |
| Превратить note / legacy subtree | `event.promote`, `event.from-block` | class/template; новый page-container + subtree move + metadata |
| Текст | existing `block.content.set/settle` и structural commands | те же canonical blocks |

UUID seeds event/field/body включены в immutable creation payload; domain validation проверяет уникальность и ownership, UI не выделяет integer ids/order tokens. Provisionally chosen UUID — ключ draft intention, не live graph fact.

Все мутации: validate envelope/types/capability → serialized authoritative read → replay/conflict check → expectedRevision → validate relation/schema/tree → prepare outliner change и property/task assertions **без commit/observable history** → one graph transaction → publish committed revision once → register one history entry → response. Ошибка подготовки/commit не оставляет pages/schema/relations. Post-commit listener error не откатывает state; committed receipt отличает такую ошибку от rejected operation.

Публичный additive prepare/composite hook outliner нужен только trusted worker/domain service. Consumers не импортируют private src и не самостоятельно генерируют order tokens. Нельзя временно открывать второй SQLite graph или вручную дублировать `attributes()`/parent/page алгоритм outliner. Legacy commands сохраняют свои tests/parity; этот scoped Phase 02 repair получает отдельный PRE.

История — один ordering lane для outliner и compound metadata operations. Undo последнего block edit сначала меняет его; следующий undo убирает project association. Inverse compound creation не оставляет live metadata/task query rows; redo сохраняет event/block UUIDs. System identity/schema definitions и private spent-operation receipt не удаляются пользовательским undo: schema остаётся initialized, receipt помнит reversal и не разрешает resurrection. При conflicting foreign update inverse отклоняется с reload/retry, не возвращает entire old database snapshot поверх чужих changes. Выбор интерфейса composition/history закрепляется failing contract tests до production.

### D7. Capture до ACK, identity и recovery

При открытии capture создаётся **provisional editor session**, дата и необязательный project prefill; граф пока не изменён. Первый explicit edit запускает immutable creation intent, но ввод остаётся доступным до ACK. Creation payload содержит owned graphId, первоначальные IDs/метаданные и template; latest rich document хранится только в существующем `drafts` под body UUID, не дублируется в create payload каждый keystroke.

Первый ACK не заменяет RichBlockEditor новым mount и не вызывает automatic navigation: текущий editor host keyed body UUID переживает переход provisional → confirmed. Пока pass активен, его draft остаётся тем же; confirmed row E объединяется с его pending presentation, не рисуется второй экземпляр. Capture идёт inline в текущем журнале; canonical detail URL доступен после создания, но открывается явным действием через coordinator. Публикация нового event row не вправе сбросить caret или переключить context во время ввода. Это отдельный PJ60 тест, а не предположение о поведении React keys между разными parent branches.

Session v1 получает optional `pendingWorkspaceOperations`, runtime validated, max 32 intents и 64 KiB на serialized intent metadata, без rich document copies. Legacy payload без поля валиден. Rich drafts остаются в своём массиве и не усекaются ради preferences. `filterSession` удерживает неизвестный block UUID **только** если он seed валидированного pending creation для этого graph scope; обычные deleted drafts фильтруются как раньше. Confirmation удаляет intent лишь при matching operation identity; latest differing drafts не удаляются старым ACK.

Pending typed metadata/link intents тоже в этом carrier, не в `workspace.v1`. UI overlay показывает edit as pending, другие committed views обновляются после ACK. Во время metadata/content save coordinator удерживает source; copyable recovery текст доступен при отказе. Malformed intent не разрешает создание, но не должен уничтожать независимо валидный rich draft: он сохраняется в recovery-only форме. Session storage failure не выдаёт success: текст остаётся в памяти, ошибка видима, user может повторить graph save/скопировать recovery input. Это не новая абсолютная гарантия сохранения каждого keystroke при power loss.

Stable graph identity — необходимое новое runtime основание, поскольку current EditorSnapshot его не раскрывает. Предлагается private **semantic runtime initialization** до выдачи ready: найти единственный graph-identity system node либо создать его один раз через тот же graph authority, с operationId и non-outliner metadata. UUID хранится в этом SQLite/OPFS graph и переживает reopen/copy; это не path hash, не identity проекта и не второй storage. Initialization до ready фиксируется отдельным contract и evidence; он не входит в просмотр Projects и не bootstrap-ит project classes. Множественные/повреждённые graph identities дают explicit initialization failure. Existing graphs получают additive identity metadata, без изменения пользовательских страниц и физического SQL schema. Initialization failure atomic, next open retryable. Это изменение runtime требует Phase 06 PRE, а новый проектный read начинается уже после initialized revision.

После reload: await runtime ready/identity → decode/validate carrier → compare actual graphId → replay identical create or resolve its durable receipt → wait live seeded blocks → flush latest drafts → acknowledge/remove matching intents. Foreign graph intent остаётся в recovery, не replays в новую graph authority. Публичные GraphId fields берутся из реально persisted UUID, не фабрикуются в renderer.

Worker creation receipt входит в тот же atomic transaction: operation identity и fingerprint **semantic payload**, не transport expectedRevision. После restart повтор already-committed identical intent возвращает acknowledgment/current projection без нового commit; другой semantic payload с тем же ID — conflict. Неподтверждённая stale creation переотправляется только после authority reload с тем же immutable payload; новые edits до ACK остаются отдельными draft/metadata intents. Если committed creation впоследствии отменена undo, receipt не разрешает автоматически воскресить deleted event; draft остаётся recovery-only.

```mermaid
sequenceDiagram
  participant U as Пользователь
  participant UI as Capture + единая session
  participant W as Graph worker
  participant DB as Авторитетный граф
  U->>UI: Ввести текст без проекта
  UI->>UI: Сохранить intent + draft
  UI->>W: event.capture.create(O, seeds, expectedRevision)
  W->>DB: Одна атомарная транзакция
  U->>UI: Дописать текст во время ожидания
  UI->>UI: Обновить тот же draft
  DB-->>W: Commit + receipt + revision
  W-->>UI: ACK, canonical UUIDs
  UI->>W: Сохранить последний document того же body UUID
  W-->>UI: ACK final input
  UI->>UI: Разрешить переход в другой journal view
```

### D8. URI и проверка scope

| URI | Section / identity |
|---|---|
| `/projects` | catalog |
| `/projects/P` | overview node P |
| `/projects/P/journal` | scoped view P, только Project/Initiative |
| `/projects/P/journal/E` | E в scope P, membership проверяется |
| `/events/E` | canonical event card, section Journal |
| `/pages/E` | существующий ordinary-page address того же E, section Knowledge |
| `/journal/D` | canonical date view, legacy day identity если существует + shared rows |

Грамматика literal UUID/date, без query strings/fragments/percent-encoded route aliases, как текущий `routes.ts`. Filter values — view preferences, не parser query parameters. Web/desktop используют единственную table; route/request/trust negative fixtures дополняются. Foreign scope address не добавляет relation; absent event не превращается в capture. Направление для recovery — explicit UI intent, не неизвестный URL. Group Journal path — typed not-found, не alias чужого проекта.

В scoped E после успешного удаления связи current P coordinator возвращает к P/journal; E сохранён и доступен canonical link. Cross-project return restores project tree/journal preferences, explicit deep link приоритетен. Codec хранит selected project/event references и role/date/filter values, но ни text, ни graph facts. Sidebar widths и остальные lifetime правила неизменны.

### D9. Dependency direction и границы

`apps → graph-client → domain schemas/services → graph-worker → graph-db/platform adapters`.

Domain содержит pure validators, relationship constraints и planning ports; не React/Electron/SQLite/Intl effects. Worker владеет serialized queue, actual graph identity, committed queries, command composition, receipts и history; platform effects приходят через adapters. UI отправляет semantic intent и редактирует локальный draft, не mutable project graph. Query DTOs/command/session payloads проходят runtime validation. Existing HTTP handlers остаются transport adapters; raw datom endpoints не добавляются.

Планируемые новые файлы: `packages/domain/src/project-journals.ts`, `packages/graph-worker/src/project-journal-service.ts`, `packages/graph-worker/src/workspace-identity.ts`, `apps/web/src/project-provider.ts`, `project-tree.tsx`, `project-journal.tsx`, `event-card.tsx`, `universal-field.tsx`. Изменяемые публичные входы: domain/worker `index.ts`, domain `commands.ts`/`editor-protocol.ts`, editor-runtime/query-service, public outliner composition API, graph-client editor/browser clients, routes, session/workspace codecs, main/style/section registry. Final scope не включает parser/schema compatibility repairs и dependency updates.

Конкретные transport entrypoints найдены: `packages/graph-worker/src/editor-node.ts`, `packages/graph-worker/src/worker.ts`, `packages/desktop-cli-runtime/src/editor-host.ts`, `scripts/editor-host.ts`, desktop request/trust handlers в `apps/desktop/src/main.ts`. Browser storage adapter — `packages/graph-db/src/browser-opfs.ts`, не несуществующий browser-runtime package. Host `request` сейчас типизирован как EditorReply даже для query: новый typed query method/overload должен валидировать workspace DTO, а не cast его в EditorReply. Vite остаётся same-origin proxy к тому же local graph owner.

Новый semantic payload имеет один domain schema; editor request и общий CommandEnvelope остаются различными legacy transport envelopes, а не двумя domain моделями. Для новых command payloads graph identity проверяется worker против owned runtime, не используется как право выбрать чужую БД. Node HTTP editor и browser Worker adapter используют одну portable planner/query логику и свой единственный authoritative store. Реальный web UI сейчас обращается к local host; OPFS worker contract проверяется отдельно и не выдаётся за уже переключённый на OPFS production editor.

## Risks / Trade-offs

- [Создание до первого ACK] → immutable seeds/receipt + один session-carrier; отдельный real reload/reopen тест. Новые placeholder UUID не объявляются live nodes.
- [История outliner сейчас не содержит properties] → bounded composition/history extension перед UI, отдельный PRE и retained undo fixtures.
- [Bootstrap identity увеличивает revision при первом runtime initialization] → versioned product metadata decision, до ready; сравнения navigation берут revision после initialization; user facts и raw DB transaction contracts не меняются. Любая конфликтующая parity assertion — hard stop с новым OpenSpec решением, а не ослабление теста.
- [Переезд версии назад не понимает pending operations] → подтвердить/экспортировать их до downgrade; старые graph facts сохраняются. Old renderer не объявляется recovery-capable для нового optional field.
- [Длинный общий журнал] → bounded range/limits, deterministic error, не скрытая truncation. Pagination отдельно.
- [Повторяющиеся заголовки встреч] → readable numbered stored titles назначаются атомарно, displayTitle и UUID остаются независимыми; existing ordinary-page lookup не переписывается.
- [Полная форма ресурсов проекта отвлечёт от capture] → сейчас name/kind/description; team/resources/budget/start/deadline проекта — следующая schema extension, задача уже имеет собственные schedule/deadline.

## Migration Plan

1. SQLite-consistent backup + new handoff с frozen pin/source evidence. Никакого наивного копирования открытого SQLite файла.
2. Под admitted Phase 02 PRE реализовать bounded composition/history; пройти retained tests/parity.
3. Phase 04 PRE: typed project/event model, explicit first-mutation schema bootstrap, invariants; старые pages не конвертируются.
4. Phase 06 PRE: additive graph identity initialization до ready, validated commands/query DTOs, same-authority bridge, pending session operations/replay. Сначала реальные restart/atomic-failure tests.
5. Phase 07 PRE: available provider, tree/journals/card/routes, UI input/geometry/recovery regressions.
6. Full verify/BDD/parity/web/desktop + fresh POST; main specs sync/archive только после реальных exit criteria и отдельного lifecycle решения.

Rollback: сохраняем новые EAV facts и old-session-compatible поля. До downgrade pending operations должны быть acknowledged или явно сохранены для recovery; old build не может silently filter новые captures. Destructive retraction/migration не входит. Identity metadata не удаляется при rollback, canonical UUID/data доступны обычному page/outliner API. Source-level protocol changes additive; old client неизвестные команды отклоняет, а не интерпретирует иначе.

## Open Questions

Материальных незакрытых решений нет. Many-to-many явно подтверждён пользователем. Остальные решения — предложенная SDD для review перед apply: page-container события, virtual project Journal, literal date/time, ограниченные promotions и first-release query limits. Font/icon polish и подписи ошибок можно уточнить при UI review без изменения identity, transactions или сценариев.
