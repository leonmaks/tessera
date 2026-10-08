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

