# Implementation run — 2026-10-08 (fix-rich-save-boundary-and-layout)

Хронология раздела 1 (красная базовая линия) и раздела 2 (минимальные правки D1–D6). Красные
транскрипты сохраняются и после перехода к зелёному. Числа замериваются прогонами ниже, а не
цитируются из планирования.

## Раздел 1 — красная базовая линия

### 1.2/1.3 unit — `pnpm test tests/unit/rich-editor-mark-coverage.test.ts tests/unit/rich-opaque.test.ts`

`Tests 4 failed | 5 passed (9)` (vitest 5.0.0):

- `rich-editor-mark-coverage.test.ts` — обе проверки красные: `expected 'undefined' to be
  'function'` (факбрика `richBlockExtensions` ещё не экспортируется; поведенческая часть —
  подмножество `markSchema` — станет проверяемой, когда конфигурация станет наблюдаемой).
- `rich-opaque.test.ts > an opaque list projects its descendants' text instead of vanishing` —
  `expected 'a\nb' to contain 'L1'`: текст потомков opaque `bulletList` теряется (дефект D3).
- `rich-opaque.test.ts > an opaque blockquote projects its inner paragraph text` —
  `expected [ 'q' ] to deeply equal [ 'q', 'inner' ]`.
- Существующие пять opaque-инвариантов (включая «opaque widget без детей → "a\nb"») остались
  зелёными — красные добавлены, ничего не ослаблено.

### 1.4 property — `pnpm test:property`

`Tests 1 failed | 22 passed (23)`. Новый инвариант сохранности текстовых листьев краснеет на
уменьшенном контрпримере: `bulletList[paragraph("!")]` между пробельными параграфами даёт
проекцию `' \n '` — лист `'!'` потерян. Существующие инварианты инъективности D2 зелёные.

### 1.6 desktop — `pnpm exec playwright test --config playwright.electron.config.ts -g "close"`

`1 failed / 2 passed (31.1s)` — базовая линия двух зелёных close-тестов сохранена; новый
`close: a rejected block save explains why the window stays open` краснеет ровно по причине
дефекта D2:

```text
Received string: "Invalid rich block document: content.0 Invalid inputПовторить сохранение"
Expected pattern: /отклон|отверг/i
```

Причина отвержения доходит только сырой строкой парсера — разбираемого отчёта нет. Перед прогоном
выполнен `pnpm build:desktop` (dist не было в рабочем дереве; артефакт gitignored).

### 1.5/1.1 e2e (часть 1) — `pnpm test:e2e tests/e2e/rich-save-boundary.spec.ts tests/e2e/block-layout.spec.ts`

Первый прогон: 5/5 красные. Один из пяти (scroll) сначала падал на самих себе — при viewport
320px недоступна боковая панель для создания страницы; тест исправлен (контент набирается в
обычном viewport, окно сжимается перед разворачиванием) и перезапущен ниже. Остальные четыре
красны по дефекту:

- `save-boundary: default shortcut formatting cannot break the block save` — после Ctrl+E/Ctrl+U
  коммит отклоняется: status `Не сохранено` вместо `Все изменения сохранены` (D1).
- `save-boundary: a rejected save is reported with its reason and retry stays honest` — alert
  содержит только `Invalid rich block document: content.0 Invalid input`, пользовательского
  объяснения нет (D2).
- `save-boundary: committed list content is visible again after reload without activation` —
  read-only проекция блока со списком пуста (`" "`), текст потерян (D3).
- `block-layout: wide window widens the column…` — ширина колонки `910` при доступных ~1530px
  (D5).

### 1.5/1.7 e2e (часть 2, после правки scroll-теста) — `pnpm test:e2e tests/e2e/block-layout.spec.ts tests/e2e/journal.spec.ts`

`3 failed / 1 flaky / 3 passed (1.2m)`:

- scroll-тест теперь краснеет по делу: `the expanded surface provides working vertical scrolling`
  — `false` (ни оверлей, ни обёртка не скроллятся; D4).
- ISO-заголовок журнала красн по причине дефекта D6: фактическое значение `8 октября 2026 г.`
  вместо `/^\d{4}-\d{2}-\d{2}$/`.
- Guard-тест переименованной страницы журнала зелёный осознанно (идентичность и так резолвится
  по дате — он сторожит THEN «не создавать вторую страницу»).
- Существующий `journal Today opens an editable canonical page` упал в первой попытке и прошёл в
  retry #1 (flaky класс до-правки этого change: страница «сегодня» на холодном старте сервера
  отрисовывается с задержкой; глобальный setup создаёт свежий SQLite на прогон — см.
  `tests/e2e/global-setup.ts`). К красной базе относится только детерминированный ISO-редкий
  прогон; flaky зафиксирован как есть, без ослабления теста.

### 1.1 BDD — `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@editor-ui`

Форма команды вместо `pnpm test:bdd --tags @editor-ui`: корневой `cucumber.mjs` профилей не
объявляет, а голый `--` на этой машине передаётся литерально и ломает вызов (зафиксировано в
tasks 1.1) — фильтр отдаётся как `--tags=@editor-ui` без разделителя.

Первый прогон дал `16 scenarios (14 passed, 2 undefined)` — шаги ещё не были зарегистрированы
(в определении потерялся суффикс `runs`); это process-ошибка теста, а не крас по дефекту, поэтому
прогон перезапущен после исправления шага. Второй прогон:

`16 scenarios (14 passed, 2 failed)` / `54 steps (52 passed, 2 failed)` / `1m 11.7s`.

Оба новых сценария красны ровно по поведению дефекта (spawn подтверждает `Running 1 test`,
т.е. сценарий реально исполнился):

- «Editor cannot create a mark the canonical document rejects» — порождённый e2e падает на
  `Не сохранено` вместо `Все изменения сохранены` после Ctrl+E/Ctrl+U (D1).
- «A rejected block save is reported with a reason» — alert содержит только сырую строку
  `Invalid rich block document: content.0 Invalid inputПовторить сохранение` (D2).

Существующие 14 сценариев набора (включая два shipped-surface interior-edit) зелёные.

## Итог раздела 1

Красная базовая линия полная: unit (mark-coverage ×2, opaque ×2), property (сохранность
листьев), e2e (`save-boundary` ×3, `block-layout` ×2, ISO-журнал ×1, плюс осознанно зелёный
guard идентичности журнала), desktop (`close: a rejected block save…`) и BDD (@editor-ui ×2).
Ни один существующий тест не ослаблен; базовая линия соседних проверок (2 зелёных close,
14 зелёных BDD) сохранена. Коммит красной базы предшествует любой production-правке.

## Green runs (раздел 2)

Production-правки: D1 (`richBlockExtensions` в packages/editor-ui + экспорт из index),
D3 (`renderOpaque` в packages/domain/src/rich-document.ts, default-ветка `renderBlock`),
D2 (`describeSaveError` в apps/web/src/main.tsx для обеих веток — task-catch и onClose-catch),
D6 (`display: iso` в openJournal, `setCalOffset(0)` сохранён), D4/D5 (style.css: переменные
`--page-margin`/`--content-max`/`--topbar-height`, `width:min(...)`+`margin:0 auto` у .document,
fixed-оверлей с `overflow-y:auto` у .block-row.max, sticky-панель `[data-max]>.rich-toolbar`,
якорь `.block-row.max .block-expand`). Перед каждым desktop/e2e-прогоном — `pnpm build:desktop`.

- `pnpm typecheck` — чисто (после каждой правки; первая итерация D2 ловит TS-несоответствие helper'а).
- Целевые unit/property: `rich-editor-mark-coverage` 2 passed, `rich-opaque` 7 passed,
  `rich-document-invariants` 23 passed (`%TEMP%\t-green-unit.txt`, `%TEMP%\t-green-prop2.txt`).
- Соседние редакторные (3.1): `editor-keymap rich-roundtrip rich-document-schema editor-runtime`
  — `Tests 32 passed (32)`; первый прогон прерван параллельным `npm run package:desktop`
  (EPERM rename node_modules/.bin — инфраструктурная коллизия, не тест), повторён чисто
  (`%TEMP%\t-green-near.txt`).
- `pnpm test` (полный vitest): `Tests 1 failed | 295 passed (296)`; единственный фейс —
  разрешённый красный набор `tests/parity/parser-references.test.ts`
  `Error: UPSTREAM_PARSER_ORACLE_MISSING: tests/parity/fixtures/parser-reference-manifest.json`.
  Suite включает `tests/unit/phase-quality-gate.test.ts` (~250s) — общая длительность ~7 мин ожидаема.
- e2e D4/D5: `pnpm test:e2e e2e/block-layout` — `2 passed`. Фиксация измерения: отступление
  вложенности считывается по `.rich-block-wrap`, т.к. inline padding строки не сдвигает границу
  самой строки (старая форма замера дала бы 0 даже при правильном рендере; в красной фазе это
  было маскировано более ранним width-фейлом того же файла).
- e2e D2/D1/D6: `rich-save-boundary` `3 passed`; `journal.spec.ts` `3 passed` (ISO, rename-guard,
  старый формат) — `%TEMP%\t-green-boundary.txt`, `%TEMP%\t-green-journal.txt`.
- Desktop: `pnpm test:desktop tests/desktop/client.spec.ts` — `3 passed (13.6s)`, включая новый
  reject-тест (`%TEMP%\t-close-desktop3.txt`).
- Полный e2e `pnpm test:e2e`: `23 passed / 1 flaky (1.1m)`, exit 0; flaky — существующий класс
  `journal Today opens an editable canonical page` (первая попытка не дождалась вставки блока,
  retry #1 зелёный) — тот же задокументированный тайминг-класс холодного сервера.
- BDD @editor-ui после правок: exit 0 (`%TEMP%\bdd-editor-ui-green.log`) — оба ранее красных
  сценария зелёные, все 16 сценариев набора проходят.
- Задача 3.2, полный BDD: `111 scenarios (111 passed) / 398 steps (398 passed)`
  (`%TEMP%\bdd-full-green.log`, exit 0).
- Задача 3.2, desktop целиком после `pnpm package:desktop` (свежие бандлы включены в
  `dist/releases/Tessera-win32-x64`): `pnpm test:desktop` — `11 passed (56.6s)`, exit 0
  (`%TEMP%\desktop-full-green.log`); включает packaged smoke, export и кросс-оболочечный
  байт-точный round-trip.
- Задача 4.2: в синхронизированном ledger таблица Open findings пуста, а прецедент
  `TESSERA-INTERIOR-EDIT-LINEBREAK` хранит одиночную строку Repaired с встроенным описанием
  находки; поэтому `TESSERA-RICH-SAVE-BOUNDARY` записана сразу строкой Repaired, содержащей
  discovery-формулировку, красную базу `d91accf` и коммит правки `2f82571` (промежуточный
  open-этап свёрнут в итоговую запись по прецеденту, а не опущен). Проверки: `pnpm check:specs`
  → `Specs: OK (21 capabilities)`; `git diff --name-only docs/COMPATIBILITY-MATRIX.md` пуст.

### Две итерации зелёной фазы D2 (честно)

1. Первая зелёная версия унифицировала текст ошибки в один `saveErrorText(error)` для обеих
   веток и сломала закрепленный контракт существующего close-теста: каналы renderer'а дают
   **разные** форматы (`task().catch → e.message` против `onClose.catch → String(e)`), и
   legacy-ожидали `Error: simulated offline` во второй ветке. Форматы каналов не меняются;
   helper оборачивает только rejection.
2. Вторая версия ловила отклонение по префиксу `/^Invalid rich block document/`, но onClose-канал
   даёт `String(e)` с префиксом `Error: ` — маркер не находился, close-тест оставался красен
   (`1 failed | 2 passed`). Исправлено на `.includes(...)` + вырезание `Error: `-префикса из
   встраиваемой причины; после этого 3/3 зелёные.

### Раздел 5 (5.1/5.3)

- 5.1 `pnpm test:parity` (`%TEMP%\parity-51.log`, exit 1): `Test Files 1 failed | 16 passed (17)`,
  `Tests 1 failed | 35 passed (36)`; единственный фейс —
  `tests/parity/parser-references.test.ts` / `UPSTREAM_PARSER_ORACLE_MISSING`
  (`AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING" instead of
  resolving`). Изолированный `test:parity` считает только parity-набор (36), полный `pnpm test`
  агрегирует все vitest-файлы (296) — красный файл в обоих случаях один и тот же. Ни один test
  double не переведён в compatible.
- 5.3 `pnpm exec openspec validate --all --strict` → `Totals: 23 passed, 0 failed (23 items)`
  (`%TEMP%\validate-53.log`, exit 0).
- 5.2 первый прогон `pnpm verify` (`%TEMP%\verify-52.log`) дал `2 failed | 294 passed (296)`:
  помимо разрешённого оракула упал `tests/unit/phase-quality-gate.test.ts > reports
  MODEL_SWITCH_REQUIRED…` — bootstrap временного fixture-репозитория не смог выполнить
  `git commit` (файл теста сам документирует класс: антивирус/индексатор на этом хосте удаляет
  только что созданный `.git`; существующий цикл retry ловит повреждение HEAD после коммита, но
  не исключение самого коммита — пред-существующая слабость harness'а, не ослабляется и не
  правится вне этого carrier'а). Изолированный повтор файла: `16 passed (16)`, exit 0
  (`%TEMP%\gate-rerun.log`) — средовый flake, продукт-код не затронут. Канонический прогон
  `pnpm verify` перезапущен без параллельных процессов (`%TEMP%\verify-52b.log`).
- 5.2 канонический `pnpm verify` (`%TEMP%\verify-52b.log`): границы/спеки/гейт-аудит зелёные,
  `GATE_STATUS: PASS`, typecheck чистый, `Test Files 1 failed | 94 passed (95)`,
  `Tests 1 failed | 295 passed (296)` — единственный фейс есть разрешённый
  `UPSTREAM_PARSER_ORACLE_MISSING`.
- 5.4 `pnpm exec openspec status --change fix-rich-save-boundary-and-layout` →
  `Progress: 4/4 artifacts complete` (proposal/specs/design/tasks); `PHASE_STATUS` переключён
  на `VERIFICATION`, после флипа обновлены только SHA-записи CURRENT_PHASE.md и tasks.md в
  существующем PRE-отчёте.
- 5.5 Свежее read-only POST-ревью (отдельная сессия, честная tier-2 самоаттестация) вынесло
  **POST PASS** с пустым mustFix: PRE-замороженные артефакты байт-совпали, область чиста
  (19 файлов в пределах scope), анти-ослабление подтверждено (единственная правка теста после
  красной базы — геометрия замера отступа; markSchema не тронут; apps/desktop/replySchema не
  тронуты), red-first цепочка коммитов подтверждена; ревьюер независимо прогнал дешёвые гейты,
  целевые unit (9 passed) и electron `-g close` (3 passed), тяжёлые наборы сверил по
  транскриптам. Отчёт: `evidence/post-implementation-gate.json`
  (`archiveAllowed: true`). Некритичные замечания ревьюера: шесть temp-артефактов `.txt` к
  моменту ревью уже удалены из `%TEMP%` (числа перемерены ревьюером заново — claims держатся;
  урок: доказательства нельзя оставлять только в volatile temp); достижимость топбара в D4
  обеспечена якорем оверлея под топбар, что слегка отличается от буквального «margin:auto»
  формулирования design при том же наблюдаемом поведении. Машиный `pnpm phase:post` →
  `GATE_STATUS: PASS` (`%TEMP%\phase-post.log`); после чекбокса 5.5 обновлены только SHA-записи
  tasks.md в обоих gate-отчётах.

- 5.6 Архивация: `pnpm exec openspec archive fix-rich-save-boundary-and-layout --yes` →
  `editor-ui: +5 added`, `tasks-journals: +1 added`, `Totals: + 6, ~ 0, - 0, → 0`, archived as
  `2026-10-08-fix-rich-save-boundary-and-layout` (путь совпал с заранее перечисленным в
  PROCESS_CONTROL_SCOPE). Дословная целостность синхронизации проверена скриптом-гарнисоном
  (транскрипт `%TEMP%\verbatim-check.log`, гарнисон удалён после замера): все шесть блоков
  `### Requirement:` из дели побайтово равны блокам в `openspec/specs/editor-ui/spec.md` и
  `openspec/specs/tasks-journals/spec.md`:
  «Editor rich formatting stays within the persisted document contract»,
  «A rejected block save is reported with its reason»,
  «Opaque rich nodes keep a readable projection»,
  «Expanded block stays scrollable and operable»,
  «Page content uses the available window width» (editor-ui) и
  «Journal day page title uses the canonical ISO date» (tasks-journals).

### Флейк-класс (отражён, не ослаблен)

Существующий `journal.spec.ts > journal Today opens an editable canonical page and stays
reversible on journal navigation` падал в отдельных прогонах (awaited count 0 / снимок before=1
vs expected 0) и проходил retry #1 — пред-существующий тайминг-класс холодного dev-сервера
(spec этого change не изменялся; retries включены конфигом). Ничего не отключалось и не удалялось.

