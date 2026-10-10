# Tasks

Порядок жёсткий: BDD-сценарий observable-поведения → красный unit/e2e/desktop-тест по причине →
минимальная правка по D1–D8 → соседние наборы против регрессии → parity-граница → полная проверка
→ POST-ревью и архив. Ни один assert существующего теста не ослабляется и не удаляется; закреплённые
сценарии пустого дня журнала, курса календаря и формата даты прогоняются как регрессия без правок
ожиданий. Если доказательство вынесет корень за пределы `IMPLEMENTATION_SCOPE` — STOP, правка
`design.md` и новый PRE, а не правка ожидания или скоупа на ходу.

Count provenance (планирующие замеры на HEAD `4920ee7f628c59d8518abb9c67e0adca97b69af1`):
`pnpm exec openspec validate --all --strict` = **22 passed / 0 failed (22 items)** до этого change,
ожидание после добавления дельт = **23 items**; `openspec status --change add-journal-and-pages-navigation`
обязан показать `Progress: 4/4 artifacts complete`. `openspec/specs/tasks-journals/spec.md` =
9 требований → 13 после синка; `openspec/specs/editor-ui/spec.md` без изменений до синка;
`node scripts/check-specs.mjs` = `Specs: OK (21 capabilities)`. `pnpm check:boundaries` =
`Architecture boundaries: OK`. Parity-набор на этой машине незелён по средовому блокеру
(`.reference/logseq` пуст — `UPSTREAM_PARSER_ORACLE_MISSING`), что регистрируется как открытый
env-gate, а не как совместимость.

Хост-форма команд (cmd.exe): составные команды через `&`/`&&` не использовать — по одной команде
на вызов; BDD-теги передаются без разделителя (`pnpm test:bdd --tags @journal-navigation`),
голый `--` ломает разбор аргументов cucumber.

## 0. Control handoff и PRE (до любой production-правки)

- [x] 0.1 Планинг-сет закоммичен (`.openspec.yaml`, `proposal.md`, `design.md`, `tasks.md`,
      три дельты, `evidence/planning-baseline-2026-10-10.md`); этот коммит становится
      `BASE_COMMIT`; `docs/phase-control/CURRENT_PHASE.md` получает handoff-комментарий оператора
      (директива 2026-10-10 дословно, решения по роутингу/именам/ленте, model-policy note фазы
      `04`), `ACTIVE_CHANGE: add-journal-and-pages-navigation`, `ACTIVE_PHASE: 04`,
      `PHASE_STATUS: PLANNING`, свежий `BASE_COMMIT`, обе scope-секции заново.
      Verify: `pnpm exec openspec validate --all --strict` (23 items / 0 failed);
      `pnpm exec openspec status --change add-journal-and-pages-navigation` (4/4);
      `pnpm check:phase-gate` (ожиданный аудит-FAIL только на статусе PLANNING без PRE-отчёта).
      Замер: планинг-сет = `0561abb`, control flip = `135f5fb`; повторная валидация после правок
      по обоим раундам ревью — `Totals: 23 passed, 0 failed (23 items)`; `pnpm check:phase-gate`
      на PLANNING дал `GATE_STATUS: PASS`.
- [x] 0.2 Fail-closed замер: `pnpm phase:pre` **до** букинга отчёта обязан дать ровно одну находку
      `... missing pre review report` и `GATE_STATUS: FAIL`. Транскрипт — в
      `evidence/planning-baseline-2026-10-10.md`.
      Verify: `pnpm phase:pre`
      Замер: транскрипт в evidence; находка ровно одна —
      `FAIL openspec/changes/add-journal-and-pages-navigation/evidence/pre-implementation-gate.json: missing pre review report`,
      `GATE_STATUS: FAIL`, exit 1.
- [x] 0.3 Букинг `evidence/pre-implementation-gate.json`: свежее read-only ревью,
      `reviewerContext: "fresh-read-only"`, `reviewedArtifacts` — машинно пересчитанные SHA-256
      замороженного планинг-сета и `docs/phase-control/CURRENT_PHASE.md`; затем
      `pnpm phase:pre` = `GATE_STATUS: PASS`, флип `PHASE_STATUS: IMPLEMENTATION` и пересчёт
      только записей `CURRENT_PHASE.md`/`tasks.md` внутри уже забуканного отчёта.
      Verify: `pnpm phase:pre`
      Замер: попытка №1 — PRE FAIL (4 mustFix, ремонт `926edc4`, отчёт букирован неотредактированным);
      попытка №2 — независимая свежая read-only сессия, PRE PASS, `newBlockers` пуст. Первая
      запись карты отклонена гейтом (`stale fingerprint for scripts/phase-quality-gate.mjs`) из-за
      ручного переноса hex; вся карта `reviewedArtifacts` перезаписана машинно (13 отпечатков),
      после чего на `PHASE_STATUS: PLANNING` получено `pnpm phase:pre` → `GATE_STATUS: PASS`.
      После флипа `PHASE_STATUS: IMPLEMENTATION` режим `--pre` по замыслу гейта больше не
      применим и отвечает `FAIL docs/phase-control/CURRENT_PHASE.md: PRE gate requires
      PHASE_STATUS=PLANNING` — это не регрессия, а штатное состояние реализации; зелёным
      контрольным прогоном этапа остаётся `pnpm check:phase-gate` (аудит) = `GATE_STATUS: PASS`,
      а отчёт PRE перечитывается режимом `--post`. По стоячему правилу после флипа обновлены
      ровно две SHA-записи — `CURRENT_PHASE.md` и `tasks.md`; выводы рецензии, `mustFix`,
      `preconditions` и остальные артефакты карты не изменялись.

## 1. Красная базовая линия: поведение раньше кода

- [x] 1.1 `tests/unit/app-routes.test.ts` — грамматика D1/D2: `parseRoute('/journal/2026-10-26')`
      → `{kind:'journal-day',date:'2026-10-26'}`, `hrefFor` того же маршрута =
      `/journal/2026-10-26` (пункт 1 постановки), `/journal` ↔ `journal-feed`, `/`,
      `/index.html`; отказы: `/journal/2026-1-5`, `/journal/2026-13-45`, `/journal/%32026`,
      `/pages/not-a-uuid`, `/journal/2026-10-26/extra`, `/foreign`, `/journal?x=1`. Закрывает
      сценарии «Day link exposes its canonical path» (форма адреса) и «Invalid date address resolves
      to no day» (адрес не даёт ни дня, ни транзакции).
      Verify: `pnpm test tests/unit/app-routes.test.ts` (красный: модуля нет)
      Замер: красный по нужной причине — `Error: Cannot find module
      '../../packages/domain/src/routes.js'`, `Test Files 1 failed (1)`, `Tests no tests`, exit 1.
      Транскрипт — `evidence/implementation-run-2026-10-10.md` (§1, 1.1).
- [x] 1.2 `tests/unit/desktop-policy-close-bounds-zoom.test.ts` — allowlist D4: принимаются
      `tessera://app/`, `/index.html`, `/journal`, `/journal/2026-10-26`, `/pages`,
      `/pages/<uuid>`; отвергаются `/journal/2026-1-5`, `/pages/x`, `/Journal`, `/journal/../etc`,
      `/index.html?next=//evil`, `https://app/journal`, `tessera://app.evil/journal`. Отказы
      проверяются парами к положительным случаям; существующие ожидания
      (`desktop-lifecycle.test.ts:5`, а в этом файле `:82` — доверие к `index.html` и `:83` —
      отказ чужому хосту) остаются без изменений, как и положительное ожидание `:4` того же
      lifecycle-файла про `index.html#page`: маршрут из fragment не выводится, а нынешнее отношение
      политики к fragment сохраняется (D4).
      Verify: `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts`
      Замер: `Tests 1 failed | 11 passed (12)`; пал именно положительный случай маршрута
      (`expected false to be true` на `trustedRenderer('tessera://app/journal', true)`), пары
      отказов зелёны, потому что политика сегодня и так fail-closed. Правка файла — только
      добавления (`git diff --numstat` → `36 0`); закреплённые `:82`/`:83` и
      `desktop-lifecycle.test.ts:4` не изменялись и прошли.
- [x] 1.3 `tests/bdd/features/journal-navigation.feature` (тег `@journal-navigation`) —
      observable-поведение ленты D6: дни с блоками показаны по убыванию даты, пустой день в ленте
      отсутствует, реальная страница с блоками в ленту не попадает, чтение ленты не меняет
      ревизию графа; виртуальное дерево D6: корневые блоки под своим днём, вложенная группа
      остаётся группой, свёрнутная остаётся скрытой, перенос блока между днями перецепляет дерево
      и не меняет UUID, запись ленты является ссылкой, а не копью. Пространства имён D5 на
      контрпримере «реальная страница с заголовком `2026-10-26` и день `2026-10-26`».
      Порядок предпосылок закреплён: сначала `page.create` (день ещё отсутствует), затем
      `journal.open`; обратный порядок через команду создания даёт коллизию заголовков
      (`packages/graph-worker/src/portable-page-runtime.ts:12-17`) и является отдельным сценарием
      «Page creation cannot cross into the journal namespace». Создание страницы утверждается и
      по росту revision ровно на одну операцию. Единственный писатель графа остаётся воркером
      (`packages/graph-worker`), UI-слой не получает второй авторитет.
      Verify: `pnpm test:bdd --tags @journal-navigation` (красный)
      Замер: `16 scenarios (1 passed, 15 failed)`, `107 steps (68 passed, 24 skipped, 15 failed)`;
      все 15 провалов — `ERR_MODULE_NOT_FOUND … apps\web\src\journal-views.js` (лента, производное
      дерево и множество реальных страниц ещё не существуют). Модуль подключается лениво
      (`await import`), поэтому остальные фичи набора во время красной фазы не ломаются. Единственный
      зелёный сценарий — «Renaming an ordinary page cannot capture a journal date identity»: это
      закрепленный отказ воркера (`editor-runtime.ts:84-88`), он обязан остаться зелёным после §2.
- [x] 1.4 `tests/e2e/navigation.spec.ts` — `<a>`-навигация D3/D7: ссылка дня имеет ровно
      `href="/journal/<дата>"`; клик по секции «Журнал» ведёт на `/journal`; `/pages` показывает
      навигатор реальных страниц с подлинными именами; `/pages/<uuid>` открывает редактируемую
      страницу; deep-link работает перезагрузкой документа; «назад/вперёд» восстанавливают экран и
      не теряют черновик (D8); адресная форма реальной страницы, подставленная UUID дня журнала,
      даёт объяснение «не найдено» со ссылкой на `/journal/<дата>` и не показывает содержимое дня;
      нерезолвляющийся адрес не переписывается молча; канонический адрес даты, для которой день не
      существует, даёт «не найдено» и не создаёт день (ни одной транзакции из навигации); адрес без
      страницы рисует ленту, а не первую страницу снапшота; клик с модификатором (Ctrl) не
      проглатывается перехватом — этот случай исполним только здесь и не подменяется юнит-тестом.
      Verify: `pnpm test:e2e navigation.spec.ts` (красный)
      Замер: прогон `pnpm test:e2e navigation.spec.ts --retries=0 --reporter=list` —
      `8 failed / 1 passed (1.7m)`. Провалы — `element(s) not found` на `.journal-feed a.feed-day`,
      `getByRole('link', { name: 'ЖУРНАЛ' })`, `nav[aria-label="Дерево страниц"]` и `.not-found`,
      то есть на отсутствии маршрутизации. Оговорка про единственный зелёный прогон («a deep link …
      survives a document reload»): он проходит по запасной выборке первой страницы
      (`apps/web/src/main.tsx:105`) и SPA-fallback dev-сервера, а не по настоящему маршруту; задача
      2.6 убирает резерв, после чего прогон обязан остаться зелёным уже по причине.
- [x] 1.5 `tests/desktop/client.spec.ts` — deep-link внутри Electron: загрузка окна на
      `/journal/<дата>` отдаёт документ приложения с ассетами, handshake закрытия по-прежнему
      проходит (доверие рендерера на маршруте), выгрузка Markdown разрешена; неизвестный путь
      документом не раздаётся.
      Verify: `pnpm build:desktop` затем `pnpm test:desktop client.spec.ts`
      Замер: `pnpm build:desktop` собрал шейл (`dist/desktop/web/index.html 0.34 kB`,
      `assets/index-BzPfjbJC.css`, `assets/index-BuCXqlvB.js`) с абсолютными путями ассетов в
      `index.html` — риск относительных путей из PRE-замечания подтверждён как отсутствующий.
      `pnpm test:desktop client.spec.ts -g "route:"` — `3 failed`: навигация главного кадра на
      `tessera://app/journal/<дата>` отвергается guard'ом (`apps/desktop/src/main.ts:115`), поэтому
      документ на маршруте не появляется, а за ним падает и прогон handshake/экспорта. Третий прогон
      вскрыл отдельный реальный пробел, который закрепляет дельта-сценарий «Query-carrying address is
      refused»: `отказ обязан быть у каждого адреса, получено: 400, 400, 400, 400, 200, 400, 400` —
      пятая позиция это `/index.html?next=//evil`, и сегодня `protocol.handle`
      (`apps/desktop/src/main.ts:105-107`) раздаёт документ по адресу с query, потому что query вовсе
      не участвует в решении.
- [x] 1.6 Красная база зафиксирована: транскрипты 1.1–1.5 сняты до правок и содержат провалы по
      причине «нет маршрутизации» (не по инфраструктуре); ни один существующий assert не изменён,
      ни один тест не помечен skipped; имена новых файлов добавлены в `IMPLEMENTATION_SCOPE`
      сверкой `git status`.
      Verify: `pnpm test tests/unit/app-routes.test.ts`
      Замер: транскрипты — `evidence/implementation-run-2026-10-10.md` (§1); версии хоста замером
      команды — `node --version` = `v24.21.0`, `pnpm --version` = `10.33.0`; контроль красной базы —
      `Test Files 1 failed (1)` при `Cannot find module '../../packages/domain/src/routes.js'`.
      `git diff --numstat` по изменённым тестовым файлам даёт нули удалённых строк (`77 0`, `36 0`),
      skipped-флагов нет; `git status --porcelain` перечисляет ровно шесть путей
      (`tests/unit/app-routes.test.ts`, `tests/unit/desktop-policy-close-bounds-zoom.test.ts`,
      `tests/bdd/features/journal-navigation.feature`, `tests/bdd/steps/journal-navigation.steps.ts`,
      `tests/e2e/navigation.spec.ts`, `tests/desktop/client.spec.ts`) — все под
      `IMPLEMENTATION_SCOPE` (`tests/**`).
      Две решения по букве грамматики, принятые при съёмке красной базы и зафиксированные здесь:
      разбор таблицы закрыт и регистрозависим (`/Journal` не маршрут — иначе задача 1.2 теряет
      смысл, а D4 требует, чтобы allowlist был ровно замыканием `parseRoute`), а каноническая дата
      проверяется строже формы из `editor-protocol.ts:26` — совпадает `\d{4}-\d{2}-\d{2}` и это
      реальный календарный день, иначе `/journal/2026-13-45` не мог бы быть отвергнут по требованию
      задачи 1.1. Оба сужения уже пересмотрены в PRE (попытка №2, предпосылка про «тот же синтаксис»
      читается как верхняя граница, а не как запрет сузить) и ни одного контрактного расширения не
      производят.

### Покрытие сценариев дельт проверяющими задачами

Каждый сценарий трёх дельт имеет адрес (сверка по `#### Scenario:`; 19 + 11 + 6 = 36).

| Требование | Сценарий | Где проверяется |
|---|---|---|
| Journal day pages are addressable by canonical date URLs | Day link exposes its canonical path | 1.1 (грамматика), 1.4 (`href`) |
| Journal day pages are addressable by canonical date URLs | Date URL resolves to the identity owned by the date | 1.4 |
| Journal day pages are addressable by canonical date URLs | Reload preserves the addressed day | 1.4 |
| Journal day pages are addressable by canonical date URLs | Invalid date address resolves to no day | 1.1, 1.4 |
| The journal feed lists non-empty journal days newest first | Days with content are listed newest first | 1.3 |
| The journal feed lists non-empty journal days newest first | Empty day is absent from the feed | 1.3 |
| The journal feed lists non-empty journal days newest first | Day becomes listed once it has content | 1.3 |
| The journal feed lists non-empty journal days newest first | Feed reading writes nothing | 1.3 (ревизия не меняется) |
| The journal feed lists non-empty journal days newest first | Ordinary pages are not part of the journal feed | 1.3 |
| Virtual tree derived from block attachment | Root blocks attach under their day | 1.3 |
| Virtual tree derived from block attachment | Nested group stays a group | 1.3 |
| Virtual tree derived from block attachment | Collapsed subtree stays collapsed | 1.3 |
| Virtual tree derived from block attachment | Moving a block reattaches it in the view | 1.3 |
| Separate navigation namespaces | Date-titled ordinary page stays ordinary | 1.3 |
| Separate navigation namespaces | Ordinary navigator omits journal days | 1.3, 1.4 |
| Separate navigation namespaces | Journal listings omit ordinary pages | 1.3 |
| Separate navigation namespaces | Namespace addresses do not cross-resolve | 1.4 (объяснение + ссылка), 1.3 (счётчики) |
| Separate navigation namespaces | Page creation cannot cross into the journal namespace | 1.3, 1.4 |
| Separate navigation namespaces | Renaming an ordinary page cannot capture a journal date identity | 1.3 (регрессия закрепленного отказа воркера — 3.1) |
| Editor navigation uses shareable first-party page URLs | Page control exposes an address | 1.4 |
| Editor navigation uses shareable first-party page URLs | Activation keeps the editor session | 1.4 (settle перед сменой экрана) |
| Editor navigation uses shareable first-party page URLs | History traversal restores the addressed view | 1.4 |
| Editor navigation uses shareable first-party page URLs | Address survives reload | 1.4, 1.5 |
| Editor navigation uses shareable first-party page URLs | Modifier clicks keep native semantics | 1.4 |
| Editor navigation uses shareable first-party page URLs | Unresolvable address explains itself | 1.4 |
| Editor navigation uses shareable first-party page URLs | Listing screen is not replaced by some page | 1.4 |
| Ordinary pages have a dedicated navigator | Navigator lists real titles only | 1.3, 1.4 |
| Ordinary pages have a dedicated navigator | Blocks appear as descendants of their page | 1.3 |
| Ordinary pages have a dedicated navigator | Opening a page from the navigator | 1.4 |
| Ordinary pages have a dedicated navigator | Creation lands on the new address | 1.3 (revision +1), 1.4 |
| Desktop shell serves the document for first-party routes only | Route address receives the editor document | 1.5 |
| Desktop shell serves the document for first-party routes only | Asset serving keeps its rules | 1.2, 1.5 |
| Desktop shell serves the document for first-party routes only | Traversal and unknown paths are refused | 1.2, 1.5 |
| Desktop shell serves the document for first-party routes only | Query-carrying address is refused | 1.2 |
| Desktop shell serves the document for first-party routes only | Malformed route is refused | 1.2 |
| Desktop shell serves the document for first-party routes only | Renderer trust follows the same closed set | 1.2, 1.5 (handshake и экспорт) |

## 2. Причина зафиксирована, минимальная правка (D1–D8)

- [x] 2.1 `packages/domain/src/routes.ts` — закрытое `AppRoute`, `parseRoute`, `hrefFor`,
      `isFirstPartyPath`, общая проверка канонической даты; реэкспорт в
      `packages/domain/src/index.ts`. Никаких browser-глобалов и реактивных импортов.
      Verify: `pnpm test tests/unit/app-routes.test.ts`; `pnpm check:boundaries`
      Замер: `pnpm test tests/unit/app-routes.test.ts` → `Test Files 1 passed (1)`,
      `Tests 9 passed (9)`; `pnpm check:boundaries` → `Architecture boundaries: OK`. Дата в маршруте
      проверяется календарно (`2026-02-30`, `2026-13-45` отвергаются — строже формы протокола), UUID —
      тем же `z.uuid()`, что и `editor-protocol.ts:3`; регистр значим (`/Journal`, `/PAGES` отвергаются),
      один хвостовой слэш нормализуется. Транскрипт — `evidence/implementation-run-2026-10-10.md` (§2).
- [x] 2.2 `packages/desktop-cli-runtime/src/shell-routes.ts` — чистый резолвер
      «ассет или маршрут» с сохранением теперешней защиты от обхода каталога;
      `desktop-policy.ts::trustedRenderer` вызывается к той же грамматике;
      `apps/desktop/src/main.ts::protocol.handle` отдаёт `index.html` по маршруту с теми же CSP
      и `X-Content-Type-Options`.
      Verify: `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts`;
      `pnpm test tests/unit/desktop-lifecycle.test.ts`
      Замер: совместный прогон трёх файлов → `Test Files 3 passed (3)`, `Tests 24 passed (24)`
      (`app-routes` 9, `desktop-lifecycle` 3, `desktop-policy-close-bounds-zoom` 12); закреплённые
      красной базой `:82`/`:83` и `desktop-lifecycle.test.ts:4` не изменялись и прошли. Резолвер
      наружу отдаётся через уже публичный подпуть `…/desktop-policy`: карта `exports` пакета
      `desktop-cli-runtime` вне `IMPLEMENTATION_SCOPE`, поэтому новая запись в ней была бы тихим
      расширением scope. `protocol.handle`: любой адрес с query отвергается до ветвей, маршрут
      получает собранный `index.html` с теми же `Content-Security-Policy` и `nosniff`, неизвестный
      путь остаётся ошибкой (`404`), а не документом. Desktop-подтверждение — задача 3.3.
- [x] 2.3 `apps/web/src/router.ts` — `navigate(route)`, подписка на `popstate`, делегированный
      перехват кликов только для внутренних левых кликов без модификаторов; замена hash-источника
      `pageId` на разрешение маршрута (D8) с сохранением settle-последовательности и правил
      кандидатуры пустого дня.
      Verify: `pnpm test:e2e navigation.spec.ts`; `pnpm test:e2e stale-session.spec.ts`
      Замер: `pnpm test:e2e navigation.spec.ts --reporter=line --workers=1` → `9 passed (16.1s)`;
      `pnpm test:e2e stale-session.spec.ts --reporter=line --workers=1` → `1 passed (6.1s)`.
      Hash-источник заменён подпиской на `popstate` (`subscribeRoutes`), при любой смене адреса
      открытая правка закрывается через тот же settle-маршрут; кандидат пустого дня и курсор
      календаря привязаны к `addressedUuid` — то есть к странице, которую адрес действительно
      разрешил, а не к списку снапшота.
- [x] 2.4 Экраны ленты и виртуального дерева `/journal` и `/journal/<дата>` (D6): селектор
      непустых дней по убыванию даты, обход дерева через существующий `collect()` со свёрнутыми
      узлами, ссылки вида `/journal/<дата>`.
      Verify: `pnpm test:bdd --tags @journal-navigation`; `pnpm test:e2e navigation.spec.ts`
      Замер: `pnpm test:bdd --tags @journal-navigation` → `16 scenarios (16 passed)`,
      `108 steps (108 passed)`; `pnpm test:e2e navigation.spec.ts --reporter=line --workers=1` →
      `9 passed (16.1s)`. Селектор дня — `journalDate !== undefined` (замер `journal.open` дал ровно
      одну страницу с этим полем и исходный `pages.length === 0`), сортировка дней — `date.localeCompare`
      по убыванию, обход — `sortedChildren`/`treeUnder` поверх тех же `parent`+`order` из снапшота,
      чем `collect()` воркера (`packages/graph-worker/src/block-query-service.ts:11-33`), с
      пропусками потомков свёрнутых узлов; ссылка дня собирается `hrefFor` и ничем иным.
      Транскрипты — `evidence/implementation-run-2026-10-10.md` (§2.3–2.6).
- [x] 2.5 Ветка `/pages` и `/pages/<uuid>` (D7) + разделение сайдбара: секция `СТРАНИЦЫ` и её
      счётчик считают только реальные страницы (поисковый список остаётся списком — меняется его
      множество, а не алгоритм сопоставления), переход после создания строится по сорту страницы,
      разрешённой в пост-командном снапшоте (день → `/journal/<дата>`, реальная страница →
      `/pages/<uuid>`; при коллизии заголовка с днём — объяснение без смены адреса, D5), календарь
      ведёт в `/journal/<дата>`, первая секция breadcrumb следует за веткой («Журнал» / «Страницы»).
      Verify: `pnpm test:e2e navigation.spec.ts`; `pnpm test:bdd --tags @journal-navigation`
      Замер: `9 passed (16.1s)` и `16 scenarios (16 passed)` соответственно (транскрипты — §2.3–2.6).
      Счётчик сайдбара — `realPages.length`, поисковый список фильтрует то же `realPages` прежним
      подстроечным сопоставлением; маршрут после создания выводится из пост-командного снапшота
      (`routeOfPage` читает `client.snapshot().pages`, то есть множество после `page.create`/
      `journal.open`, а не предположение формы); коллизия обрабатывается без молчаливой переписки:
      адрес остаётся, показывается explanation-панель со ссылкой `/journal/<дата>` — прогон
      «a journal day UUID under the ordinary page address explains itself without showing the day».
      Побочная находка интегрирована здесь же: сайдбар сжимал `nav` до 19 px и последние ссылки
      были некликабельны (`elementFromPoint` центра последней ссылки — `FOOTER`), починено минимально
      в `apps/web/src/style.css` с замером до/после (`19 px → 180 px`, клик прошёл).
- [x] 2.6 Состояние «Страница не найдена» для нерезолвляющегося маршрута без молчаливой
      переписки адреса (D8, Отказоустойчивость): адресная форма реальной страницы с UUID дня
      журнала даёт объяснение со ссылкой на `/journal/<дата>` и не показывает содержимое дня;
      убрана резервная выборка `state.pages.find(p => p.uuid === pageId) ?? state.pages[0]`
      (`apps/web/src/main.tsx:105`) — адрес без страницы рисует ленту либо обзор реальных страниц.
      Второе является наблюдаемым изменением поведения и зарегистрировано в proposal Impact и в
      сценарии «Listing screen is not replaced by some page».
      Verify: `pnpm test:e2e navigation.spec.ts`
      Замер: `9 passed (16.1s)`; закреплена связка прогонов «a journal day UUID under the ordinary
      page address explains itself without showing the day» (объяснение + ссылка на адрес дня,
      `[data-block]` отсутствует), «a canonical date without a day and a non-canonical date both
      resolve to nothing and write nothing» (ни одного нового блока/страницы в снапшоте после захода
      на адрес) и «an address without a page draws the listing instead of some page» (пустой график →
      `/journal` даёт экран ленты с нулём дней, а не редактор произвольной страницы). Резервная
      выборка `?? state.pages[0]` удалена: страница существует только как разрешение адреса, а
      кандидат очистки пустого дня и курсор календаря берутся из `addressedUuid`; затронутые
      закрепленные эффекты проверены отдельно — `stale-session.spec.ts` `1 passed (6.1s)` и
      `session-restore.spec.ts` в связке `13 passed (41.5s)`. Транскрипты — §2.3–2.6.
- [x] 2.7 Перенос носителя адреса в существующих e2e-наборах, где hash был способом навигации:
      `tests/e2e/journal.spec.ts:474` (с комментарием `:472` про запасной вариант на первой
      странице) и `tests/e2e/session-restore.spec.ts:243`, `:262`. Меняются только шаги перехода
      (переход по маршруту вместо записи hash) и, где ожидание опиралось на резервную выборку
      первой страницы, — оно переписывается на ожидаемый экран; ни одно утверждение о пустом дне,
      курсе календаря, формате даты или восстановлении сессии не ослабляется и не удаляется.
      Расхождение ожидания после переноса = STOP и корневой анализ вместо правки ожидания.
      Verify: `pnpm test:e2e journal.spec.ts`; `pnpm test:e2e session-restore.spec.ts`
      Замер: `pnpm test:e2e journal.spec.ts …` → `16 passed (55.1s)`;
      `pnpm test:e2e session-restore.spec.ts …` → `4 passed (24.8s)`; оба набора зелёные и в составе
      финального полного прогона (§3.4). Hash-шаги заменены адресами: в `journal.spec.ts` —
      `page.goto('/journal')` + `.journal-feed` + `[data-block]` = 0 вместо записи несуществующего
      hash (ожидание «не кандидат» стало прямым наблюдением экрана списка), в `session-restore.spec.ts`
      — открытие дня `/journal/<дата>` и уход кликом по ссылке `/pages/<uuid>` без перезагрузки.
      Счётчик фоновой транзакции в `journal.spec.ts` пересчитан по `journalDate === undefined`
      (реальные страницы): инвариант «ровно одна принятая фоновая транзакция» не изменился.
      За пределами перечисленных файлов перенос затронул ещё два места, и оба — только носитель:
      роль локатора навигатора `button` → `link` в `working-editor.spec.ts:104`,`:115` и
      `cross-shell.spec.ts:103`,`:110`,`:111`. Отдельно зафиксировано расхождение ожидания
      (`session-restore.spec.ts › selection and expanded block survive reload`): корневой анализ
      вместо правки ожидания дал дефект теста-носителя (проверка «ключ существует» вместо проверки
      содержимого при закрепленном дебаунсе ~300 мс), замер — `evidence/implementation-run-2026-10-10.md`
      (§3.0); четыре assert восстановлены дословно, ожидание усилено.

## 3. Соседние suites против регрессии

- [x] 3.1 Закреплённые сценарии пустого дня и курса календаря без правок ожиданий: шесть
      сценариев `A journal day without blocks is removed when the user leaves it` и четыре
      `The journal calendar marks the open journal day`, плюс формат даты журнала.
      Verify: `pnpm test:e2e journal.spec.ts`; `pnpm test:e2e block-settle.spec.ts`
      Замер: `pnpm test:e2e journal.spec.ts --reporter=line --workers=1` на итоговом дереве →
      `16 passed (1.6m)`, exit 0 (первый изолированный прогон после §2.7 давал `16 passed (55.1s)`);
      тот же файл зелёный и в финальном полном прогоне (`1 skipped`, `56 passed (5.2m)`). Ожидания
      не правились: дифф `tests/e2e/journal.spec.ts` содержит только перенос носителя перехода
      (задача 2.7) и пересчёт счётчика по `journalDate === undefined`. Второе имя файла в Verify-строке
      в репозитории отсутствует — settle-контракт живёт в BDD-носителе, снят напрямую:
      `pnpm test:bdd --tags @block-settle` → `4 scenarios (4 passed)`, `31 steps (31 passed)`.
      Соответствие шести/четырёх/трёх сценариев main-спеки конкретным прогонам разобрано построчно
      (`evidence/…implementation-run-2026-10-10.md`, §3.5 вместе с «Уточнением к букве шага»); там же
      отмечено, что Verify-строка — опечатка самого этого change, а не дыра покрытия.
- [x] 3.2 Автосохранение, восстановление сессии, zoom и границы редактирования.
      Verify: `pnpm test:e2e autosave.spec.ts`; `pnpm test:e2e session-restore.spec.ts`;
      `pnpm test:e2e zoom.spec.ts`; `pnpm test:e2e rich-save-boundary.spec.ts`
      Замер: совместный изолированный прогон четырёх файлов (+`editor.spec.ts`) →
      `1 skipped`, `22 passed (2.0m)`, exit 0; отдельно `session-restore.spec.ts` ранее давал
      `4 passed (24.8s)` (§2.7), и все четыре файла зелёные в финальном полном прогоне
      (`1 skipped`, `56 passed (5.2m)`). Единственный пропуск — предсуществующий `test.fixme`
      `editor.spec.ts › @phase-07 backlink panel…`, пропускавшийся и в красной базе. Ослаблений нет:
      единственная правка в этих файлах — усиление wait'а в `session-restore.spec.ts:131-145` при
      дословно восстановленных assert (корневой анализ — §3.0). Транскрипты — §3.5.
- [x] 3.3 Полный desktop-набор, включая упакованный рестарт и изоляцию рендерера.
      Verify: `pnpm build:desktop` затем `pnpm test:desktop`
      Замер: `pnpm build:desktop` → `dist/desktop/web/index.html 0.34 kB`,
      `assets/index-YUf6Jxmr.css 9.41 kB`, `assets/index-cZnB8tMR.js 716.98 kB` (вторая сборка, уже
      с фиксом close-пути); `pnpm test:desktop --reporter=line --workers=1` → `24 passed (1.4m)` —
      включая изоляцию рендерера, упакованный рестарт `packaged: offline restart from path with
      spaces preserves UUIDs and revision`, оба `ownership:`-прогона, `cross-shell:`-дифференциал и
      три `route:`-прогона задачи 1.5. Первый прогон после §2 давал `7 failed, 17 passed (3.4m)`:
      шесть провалов — закреплённый контракт «desktop restores … last opened page» перестал
      маскироваться резервной выборкой первой страницы (замер: путь выхода Electron не доходит до
      `pagehide`-писателя, `session=null` после закрытия без паузы), исправлено production-правкой
      `apps/web/src/main.tsx:457` (`persistSessionImmediate()` в подтверждённом пути закрытия), и
      один — носитель навигатора. Замеры до/после и разбор — `evidence/…implementation-run-2026-10-10.md`
      (§3.3).
- [x] 3.4 unit/property + статические проверки.
      Verify: `pnpm test`; `pnpm typecheck`; `pnpm check:boundaries`; `pnpm check:specs`
      Замер (все четыре — поверх итогового дерева, после правки close-пути из §3.3):
      `pnpm test` → `Test Files  1 failed | 102 passed (103)`, `Tests  1 failed | 390 passed (391)`,
      `Duration 181.98s`; единственный провал —
      `tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
      upstream provider`, `Error: UPSTREAM_PARSER_ORACLE_MISSING` (стоящий env-блокер, см. 5.1;
      состав провала совпадает с красной базой §1.6 и с прогоном 186.89s до последней правки).
      `pnpm typecheck` (`tsc -p tsconfig.json --noEmit`) → exit 0 без вывода;
      `pnpm check:boundaries` → `Architecture boundaries: OK`;
      `pnpm check:specs` → `Specs: OK (21 capabilities)`. Транскрипты — §3.4/§3.5.

## 4. Доказательства и документы

- [x] 4.1 `evidence/implementation-run-2026-10-10.md` — красная базовая линия (транскрипты 1.1–1.5
      до правок), зелёные прогоны 2.x/3.x по задачам, номера коммитов красной линии и производственных
      правок.
      Verify: файл существует и цитирует фактические прогоны
      Замер: файл — §1 (красная база: 1.1 модуля нет, 1.2 `1 failed | 11 passed`, 1.3
      `15 failures / 16 scenarios`, 1.4 `8 failed, 1 passed`, 1.5 `3 failed`, 1.6 итог), §2 (зелёные
      прогоны 2.1/2.2, 2.3–2.6, побочная находка по сайдбару, закрепы 2.4–2.6), §3 (регрессии и
      переносы 3.1–3.4 + финальные прогоны 3.5). Версии хоста сняты командой и записаны в §3.4:
      `node --version` = `v24.21.0`, `pnpm --version` = `10.33.0`. Номера коммитов (сняты
      `git rev-parse`/`git log`): красная линия — `c86c5ed`
      (`test(navigation): red baseline for routes, journal feed views and shell allowlist
      (tasks 1.1-1.6)`), букинг PRE PASS и флип в IMPLEMENTATION — `309d807`, BASE_COMMIT control-
      записи — `0561abb33ed5248d08867a4011cb82ff9faa1333` (он же коммит планирующего набора),
      производственные правки — `9e6af1c053c312341d41679a0de5976f43e96236`
      (`feat(navigation): address-routed journal feed and page tree (tasks 2.1-3.4)`,
      22 файлов, 968 добавлений / 88 удалений).
- [x] 4.2 `docs/VERIFICATION-LEDGER.md` — строка carrier'а, регистрация границы
      не-эквивалентности маршрутизации (у закреплённого upstream своя схема адресации; новых
      upstream-execution доказательств change не производит) и открытого env-блокера
      `UPSTREAM_PARSER_ORACLE_MISSING`; `docs/DESKTOP.md` — раздел о первосторонних маршрутах
      оболочки и о требовании rewrite для веб-прода. `docs/COMPATIBILITY-MATRIX.md` не меняется:
      новых уровней совместимости change не вносит (фиксация причины в ledger).
      Verify: `git diff --name-only` перечисляет ровно ожидаемые файлы
      Замер: после коммита производственных правок `git diff --name-only` пусто (дерево чистое:
      `git status --porcelain` пусто), поэтому состав носителя снимается как `git diff --name-only
      0561abb3… HEAD` = ровно 32 пути, и все они ожидаемые: 9 производственных
      (`apps/desktop/src/main.ts`; `apps/web/src/journal-views.ts`, `main.tsx`, `router.ts`,
      `style.css`; `packages/domain/src/routes.ts`, `index.ts`;
      `packages/desktop-cli-runtime/src/desktop-policy.ts`, `shell-routes.ts`); 10 тестовых
      (`tests/unit/app-routes.test.ts`, `tests/unit/desktop-policy-close-bounds-zoom.test.ts`,
      `tests/e2e/{journal,navigation,session-restore,working-editor}.spec.ts`,
      `tests/desktop/{client,cross-shell}.spec.ts`,
      `tests/bdd/{features/journal-navigation.feature,steps/journal-navigation.steps.ts}`); 10 путей
      change (proposal, design, tasks, дельты `tasks-journals` и `editor-ui` — правки PRE round-1
      mustFix, `desktop-cli-runtime` с BASE не менялся, 5 evidence-файлов); 3 документа
      (`docs/DESKTOP.md`, `docs/VERIFICATION-LEDGER.md`, `docs/phase-control/CURRENT_PHASE.md`).
      Вне диффа остались синк-таргеты `openspec/specs/**` и матрица:
      `git diff --name-only 0561abb3… HEAD -- docs/COMPATIBILITY-MATRIX.md` → пусто. Все 32 пути
      покрыты IMPLEMENTATION_SCOPE ∪ PROCESS_CONTROL_SCOPE control-записи (то же самое проверяет
      машинный гейт прогоном scope-аудита).

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 Parity-прогон с честной фиксацией среднего блокера (ослабления ожиданий нет).
      Verify: `pnpm test:parity`
      Замер: `pnpm test:parity --reporter=dot` → `Test Files  1 failed | 16 passed (17)`,
      `Tests  1 failed | 35 passed (36)` (9.14s; переснято поверх итогового дерева — тот же состав,
      `Duration 9.04s`). Единственный провал —
      `tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
      upstream provider` с `Error: UPSTREAM_PARSER_ORACLE_MISSING` — стоящий env-блокер Phase 03
      (операторское исключение в `docs/VERIFICATION-LEDGER.md`, черновик `restore-parser-oracle`);
      тест не помечен skipped, его assert не редактировался, дерева под `packages/parser`,
      `packages/references` и `tests/parity` change не касается вообще. Ближайшие настоящие
      upstream-execution-строки (`tasks-journals`, `properties-classes`, `query-engine`) прошли без
      правок; новых parity-доказательств этот change не производит и не заявляет (route-грамматика —
      продуктовое решение, граница зафиксирована в реестре), `docs/COMPATIBILITY-MATRIX.md` не
      тронута. Транскрипт — `evidence/implementation-run-2026-10-10.md` (§3.4).
- [x] 5.2 Полная проверка.
      Verify: `pnpm verify`
      Замер: `pnpm verify` = `check:boundaries && check:specs && check:phase-gate && typecheck && test`
      поверх закоммиченного дерева (`9e6af1c`). Первые четыре шага зелёные:
      `Architecture boundaries: OK`, `Specs: OK (21 capabilities)`,
      `GATE_STATUS: PASS` (+ `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k;
      test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k`), `tsc --noEmit` без вывода.
      Падает последний шаг — `Test Files  1 failed | 102 passed (103)`,
      `Tests  1 failed | 390 passed (391)` (`Duration 185.37s`), единственный провал
      `tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
      upstream provider`, итоговый exit code 1. Это ровно тот же переносимый env-блокер
      `UPSTREAM_PARSER_ORACLE_MISSING` из 5.1: `pnpm verify` давал exit 1 на этом же тесте и до start
      носителя (красная база §1.6), и после него; перемаркировки в «skipped» или ослабления assert нет,
      черновик `restore-parser-oracle` остаётся отдельным handoff. Граница честно зафиксирована в
      реестре (`docs/VERIFICATION-LEDGER.md`, раздел carrier'а).
- [x] 5.3 Флип `PHASE_STATUS: VERIFICATION`, букинг POST-отчёта свежего read-only ревью,
      `pnpm phase:post` = `GATE_STATUS: PASS`, синк трёх дельт в main-спеки побайтово,
      `openspec validate --all --strict` = 0 ошибок, архив change и возврат контроля к
      `HANDOFF_REQUIRED` с `NEXT_PHASE_ALLOWED: false`.
      Verify: `pnpm phase:post`; `pnpm exec openspec validate --all --strict`
      Замер: по шагам. (а) Флип `PHASE_STATUS: IMPLEMENTATION → VERIFICATION` вместе с тиками 3.x/4.x/5.1/5.2 —
      коммит `e316074`. (б)Свежий строго read-only обзор (делегированный ревьюер без истории реализующей
      сессии, честная самоаттестация максимум Qwen-class tier 2 при REVIEW_MODEL Qwen3.8-Flash-Next-262k)
      вынес **POST PASS** с пустым `mustFix`; отчёт букован в
      `evidence/post-implementation-gate.json` (24 машиной переснятых SHA-256; 23 из них побайтово совпали со
      снятыми ревьюером, разошёлся только refreshнутый по standing-правилу `pre-implementation-gate.json`).
      (в) `pnpm phase:post` → `GATE_STATUS: PASS` (exit 0) на дереве букинга `7b0df9e`; до букинга тот же шаг
      давал FAIL ровно с тремя находками, а первым прогоном после букинга — FAIL на двух вне-scope temp-скриптах,
      которые были удалены (лестница зафиксирована в evidence §5; ожиданий гейта не трогали).
      (г) Архив: `pnpm exec openspec archive add-journal-and-pages-navigation --yes` →
      `Applying changes to openspec/specs/desktop-cli-runtime/spec.md: + 1 added`,
      `editor-ui: + 2 added`, `tasks-journals: + 4 added`, `Totals: + 7, ~ 0, - 0, → 0`,
      `Change 'add-journal-and-pages-navigation' archived as '2026-10-10-add-journal-and-pages-navigation'`.
      Побайтовая сверка после синка: все семь блоков `### Requirement:` из дельт встречаются в main-спеках
      ровно один раз дословно (`ALL BLOCKS BYTE-VERBATIM`; скрипт пересчёта удалён сразу после прогона).
      Предупреждение CLI про 24/25 задач — это сама задача 5.3, отмечаемая этим же шагом; честный след
      остаётся в транскрипте. (д) `pnpm exec openspec validate --all --strict` →
      `Totals: 22 passed, 0 failed (22 items)` (было 23 предмета с живым change — после архива их 22),
      INFO-строки только «Requirement text is very long». (е) Контроль возвращён к
      `PHASE_STATUS: HANDOFF_REQUIRED`, `NEXT_PHASE_ALLOWED: false`, `ARCHIVE_ALLOWED: false`
      (запасов на архив нет); терминальный транскрипт `pnpm check:phase-gate` →
      `IMPLEMENTATION_LOCKED: true`, `FAIL active OpenSpec change does not exist:
      add-journal-and-pages-navigation`, `GATE_STATUS: FAIL` — ожидаемое состояние конца этапа по прецеденту
      2026-10-08/2026-10-09, зацитированное в control-записи и не чинимое.

## Explicitly out of scope (здесь не чинить)

- Ссылки на реальные страницы из журнала — **план оператора, зарегистрированный 2026-10-10**:
  уровень «из блока» (развитие существующих `references`/backlinks) и уровень «напрямую со
  страницы журнала» (потребует нового типа ребра страница→страница и своего контракта в
  queries/backlinks; оператор просил отдельно оценить нужность). Ни один уровень здесь не
  проектируется и не реализуется.
- Отдельный тип сущности для дней журнала, миграции схемы SQLite, изменения
  `editorCommandSchema`/`editorSnapshotSchema`.
- Поверхности `sync`, `remote-api`, `query-engine`, `plugins`, `properties-classes`.
- SSR/пререндер, i18n-слаги дат, серверная авторизация маршрутов, история URL как граф-данные.
- Правила пустого дня, формат заголовка дня, сворачивание блоков
  (`TESSERA-LOCAL-COLLAPSE`), rich-клавиатура (`TESSERA-RICH-BLOCK-KEYBOARD`).
- Алгоритм сопоставления и ранжирования sidebar-поиска: секция `СТРАНИЦЫ` — тот же поисковый
  список, и задача 2.5 меняет только его множество (реальные страницы), а не matching/ranking.
