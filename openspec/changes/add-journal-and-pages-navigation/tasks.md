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

- [ ] 0.1 Планинг-сет закоммичен (`.openspec.yaml`, `proposal.md`, `design.md`, `tasks.md`,
      три дельты, `evidence/planning-baseline-2026-10-10.md`); этот коммит становится
      `BASE_COMMIT`; `docs/phase-control/CURRENT_PHASE.md` получает handoff-комментарий оператора
      (директива 2026-10-10 дословно, решения по роутингу/именам/ленте, model-policy note фазы
      `04`), `ACTIVE_CHANGE: add-journal-and-pages-navigation`, `ACTIVE_PHASE: 04`,
      `PHASE_STATUS: PLANNING`, свежий `BASE_COMMIT`, обе scope-секции заново.
      Verify: `pnpm exec openspec validate --all --strict` (23 items / 0 failed);
      `pnpm exec openspec status --change add-journal-and-pages-navigation` (4/4);
      `pnpm check:phase-gate` (ожиданный аудит-FAIL только на статусе PLANNING без PRE-отчёта).
      Замер:
- [ ] 0.2 Fail-closed замер: `pnpm phase:pre` **до** букинга отчёта обязан дать ровно одну находку
      `... missing pre review report` и `GATE_STATUS: FAIL`. Транскрипт — в
      `evidence/planning-baseline-2026-10-10.md`.
      Verify: `pnpm phase:pre`
      Замер:
- [ ] 0.3 Букинг `evidence/pre-implementation-gate.json`: свежее read-only ревью,
      `reviewerContext: "fresh-read-only"`, `reviewedArtifacts` — машинно пересчитанные SHA-256
      замороженного планинг-сета и `docs/phase-control/CURRENT_PHASE.md`; затем
      `pnpm phase:pre` = `GATE_STATUS: PASS`, флип `PHASE_STATUS: IMPLEMENTATION` и пересчёт
      только записей `CURRENT_PHASE.md`/`tasks.md` внутри уже забуканного отчёта.
      Verify: `pnpm phase:pre`
      Замер:

## 1. Красная базовая линия: поведение раньше кода

- [ ] 1.1 `tests/unit/app-routes.test.ts` — грамматика D1/D2: `parseRoute('/journal/2026-10-26')`
      → `{kind:'journal-day',date:'2026-10-26'}`, `hrefFor` того же маршрута =
      `/journal/2026-10-26` (пункт 1 постановки), `/journal` ↔ `journal-feed`, `/`,
      `/index.html`; отказы: `/journal/2026-1-5`, `/journal/2026-13-45`, `/journal/%32026`,
      `/pages/not-a-uuid`, `/journal/2026-10-26/extra`, `/foreign`, `/journal?x=1`.
      Verify: `pnpm test tests/unit/app-routes.test.ts` (красный: модуля нет)
      Замер:
- [ ] 1.2 `tests/unit/desktop-policy-close-bounds-zoom.test.ts` — allowlist D4: принимаются
      `tessera://app/`, `/index.html`, `/journal`, `/journal/2026-10-26`, `/pages`,
      `/pages/<uuid>`; отвергаются `/journal/2026-1-5`, `/pages/x`, `/Journal`, `/journal/../etc`,
      `/index.html?next=//evil`, `https://app/journal`, `tessera://app.evil/journal`.
      Существующие отрицательные ожидания (`desktop-lifecycle.test.ts:5`,
      `desktop-policy-close-bounds-zoom.test.ts:82-83`) остаются без изменений.
      Verify: `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts`
      Замер:
- [ ] 1.3 `tests/bdd/features/journal-navigation.feature` (тег `@journal-navigation`) —
      observable-поведение ленты D6: дни с блоками показаны по убыванию даты, пустой день в ленте
      отсутствует, ссылка дня ведёт на `/journal/<дата>`, вложенные блоки остаются группой внутри
      своего дня; D5: реальная страница с заголовком `2026-10-26` не появляется ни в ленте, ни в
      календарной ветке, а день журнала не появляется в навигаторе `/pages` — при двух разных UUID.
      Verify: `pnpm test:bdd --tags @journal-navigation` (красный)
      Замер:
- [ ] 1.4 `tests/e2e/navigation.spec.ts` — `<a>`-навигация D3/D7: ссылка дня имеет ровно
      `href="/journal/<дата>"`; клик по секции «Журнал» ведёт на `/journal`; лента `/journal`
      упорядочена по убыванию; `/pages` показывает навигатор реальных страниц с подлинными
      именами; `/pages/<uuid>` открывает редактируемую страницу; deep-link работает перезагрузкой
      документа; «назад/вперёд» восстанавливают экран и не теряют черновик (D8).
      Verify: `pnpm test:e2e navigation.spec.ts` (красный)
      Замер:
- [ ] 1.5 `tests/desktop/client.spec.ts` — deep-link внутри Electron: загрузка окна на
      `/journal/<дата>` отдаёт документ приложения с ассетами, handshake закрытия по-прежнему
      проходит (доверие рендерера на маршруте), выгрузка Markdown разрешена; неизвестный путь
      документом не раздаётся.
      Verify: `pnpm build:desktop` затем `pnpm test:desktop client.spec.ts`
      Замер:

## 2. Причина зафиксирована, минимальная правка (D1–D8)

- [ ] 2.1 `packages/domain/src/routes.ts` — закрытое `AppRoute`, `parseRoute`, `hrefFor`,
      `isFirstPartyPath`, общая проверка канонической даты; реэкспорт в
      `packages/domain/src/index.ts`. Никаких browser-глобалов и реактивных импортов.
      Verify: `pnpm test tests/unit/app-routes.test.ts`; `pnpm check:boundaries`
      Замер:
- [ ] 2.2 `packages/desktop-cli-runtime/src/shell-routes.ts` — чистый резолвер
      «ассет или маршрут» с сохранением теперешней защиты от обхода каталога;
      `desktop-policy.ts::trustedRenderer` вызывается к той же грамматике;
      `apps/desktop/src/main.ts::protocol.handle` отдаёт `index.html` по маршруту с теми же CSP
      и `X-Content-Type-Options`.
      Verify: `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts`;
      `pnpm test tests/unit/desktop-lifecycle.test.ts`
      Замер:
- [ ] 2.3 `apps/web/src/router.ts` — `navigate(route)`, подписка на `popstate`, делегированный
      перехват кликов только для внутренних левых кликов без модификаторов; замена hash-источника
      `pageId` на разрешение маршрута (D8) с сохранением settle-последовательности и правил
      кандидатуры пустого дня.
      Verify: `pnpm test:e2e navigation.spec.ts`; `pnpm test:e2e stale-session.spec.ts`
      Замер:
- [ ] 2.4 Экраны ленты и виртуального дерева `/journal` и `/journal/<дата>` (D6): селектор
      непустых дней по убыванию даты, обход дерева через существующий `collect()` со свёрнутыми
      узлами, ссылки вида `/journal/<дата>`.
      Verify: `pnpm test:bdd --tags @journal-navigation`; `pnpm test:e2e navigation.spec.ts`
      Замер:
- [ ] 2.5 Ветка `/pages` и `/pages/<uuid>` (D7) + разделение сайдбара: секция `СТРАНИЦЫ` и её
      счётчик считают только реальные страницы, форма создания ведёт на `/pages/<uuid>`,
      календарь ведёт в `/journal/<дата>`.
      Verify: `pnpm test:e2e navigation.spec.ts`; `pnpm test:bdd --tags @journal-navigation`
      Замер:
- [ ] 2.6 Состояние «Страница не найдена» для нерезолвляющегося маршрута без молчаливой
      переписки адреса (D8, Отказоустойчивость).
      Verify: `pnpm test:e2e navigation.spec.ts`
      Замер:

## 3. Соседние suites против регрессии

- [ ] 3.1 Закреплённые сценарии пустого дня и курса календаря без правок ожиданий: шесть
      сценариев `A journal day without blocks is removed when the user leaves it` и четыре
      `The journal calendar marks the open journal day`, плюс формат даты журнала.
      Verify: `pnpm test:e2e journal.spec.ts`; `pnpm test:e2e block-settle.spec.ts`
      Замер:
- [ ] 3.2 Автосохранение, восстановление сессии, zoom и границы редактирования.
      Verify: `pnpm test:e2e autosave.spec.ts`; `pnpm test:e2e session-restore.spec.ts`;
      `pnpm test:e2e zoom.spec.ts`; `pnpm test:e2e rich-save-boundary.spec.ts`
      Замер:
- [ ] 3.3 Полный desktop-набор, включая упакованный рестарт и изоляцию рендерера.
      Verify: `pnpm build:desktop` затем `pnpm test:desktop`
      Замер:
- [ ] 3.4 unit/property + статические проверки.
      Verify: `pnpm test`; `pnpm typecheck`; `pnpm check:boundaries`; `pnpm check:specs`
      Замер:

## 4. Доказательства и документы

- [ ] 4.1 `evidence/implementation-run-2026-10-10.md` — красная базовая линия (транскрипты 1.1–1.5
      до правок), зелёные прогоны 2.x/3.x по задачам, версии `node`/`pnpm` замером команды,
      номера коммитов красной линии и производственных правок.
      Verify: файл существует и цитирует фактические прогоны
      Замер:
- [ ] 4.2 `docs/VERIFICATION-LEDGER.md` — строка carrier'а, регистрация границы
      не-эквивалентности маршрутизации (у закреплённого upstream своя схема адресации; новых
      upstream-execution доказательств change не производит) и открытого env-блокера
      `UPSTREAM_PARSER_ORACLE_MISSING`; `docs/DESKTOP.md` — раздел о первосторонних маршрутах
      оболочки и о требовании rewrite для веб-прода. `docs/COMPATIBILITY-MATRIX.md` не меняется:
      новых уровней совместимости change не вносит (фиксация причины в ledger).
      Verify: `git diff --name-only` перечисляет ровно ожидаемые файлы
      Замер:

## 5. Parity-граница, полная проверка, гейты и архив

- [ ] 5.1 Parity-прогон с честной фиксацией среднего блокера (ослабления ожидааний нет).
      Verify: `pnpm test:parity`
      Замер:
- [ ] 5.2 Полная проверка.
      Verify: `pnpm verify`
      Замер:
- [ ] 5.3 Флип `PHASE_STATUS: VERIFICATION`, букинг POST-отчёта свежего read-only ревью,
      `pnpm phase:post` = `GATE_STATUS: PASS`, синк трёх дельт в main-спеки побайтово,
      `openspec validate --all --strict` = 0 ошибок, архив change и возврат контроля к
      `HANDOFF_REQUIRED` с `NEXT_PHASE_ALLOWED: false`.
      Verify: `pnpm phase:post`; `pnpm exec openspec validate --all --strict`
      Замер:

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
- Переиспользование sidebar-поиска между ветками и любые изменения поиска.
