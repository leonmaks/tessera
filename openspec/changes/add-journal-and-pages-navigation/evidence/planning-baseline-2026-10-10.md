# Планирующий базовый замер — add-journal-and-pages-navigation

Замерено при планировании change 2026-10-10 на HEAD `4920ee7f628c59d8518abb9c67e0adca97b69af1`
(коммит прямой правки оператора: breadcrumb «Журнал», удаление LOCAL). Каждая строка — результат
фактически выполненной команды; ожидаемые значения помечены как ожидания и не выдаются за замеры.

## Хост и версии (замером команды, не по памяти)

| команда | вывод |
|---|---|
| `node --version` | `v24.21.0` |
| `pnpm --version` | `10.33.0` |

Требование `engines.node >= 22.20.0` удовлетворено.

## Базовые счётчики проверок до change

| команда | фактический вывод |
|---|---|
| `pnpm exec openspec validate --all --strict` | `Totals: 22 passed, 0 failed (22 items)` + 12 сообщений `ℹ [INFO] Requirement text is very long` (INFO вердикт не меняют) |
| `node scripts/check-specs.mjs` (`pnpm check:specs`) | `Specs: OK (21 capabilities)` |
| `node scripts/check-boundaries.mjs` (`pnpm check:boundaries`) | `Architecture boundaries: OK` |

Ожидание после добавления трёх дельт этого change: `openspec validate --all --strict` обязан
показать `23 items / 0 failed`, `check:specs` остаётся `21 capabilities` (новые возможности не
создаются), `check:boundaries` обязан остаться `OK`.

## Состояние контроля

`docs/phase-control/CURRENT_PHASE.md`: `PHASE_STATUS: HANDOFF_REQUIRED`,
`ACTIVE_CHANGE: add-active-day-marking-and-empty-cleanup` (заархивирован 2026-10-09),
`NEXT_PHASE_ALLOWED: false`. Поэтому `pnpm check:phase-gate` уже в состоянии планирования даёт
терминальный FAIL вида «active OpenSpec change does not exist» — ожидаемое состояние конца
дорожной карты, а не регрессия (зарегистрировано там же, в control-рекорде).

## Fail-closed замеры гейта

Замер `pnpm phase:pre` **до** букинга PRE-отчёта выполняется после коммита планинг-сета и флипа
`PHASE_STATUS: PLANNING` (задача 0.2); его транскрипт дописывается в этот файл, потому что до
флипа режим `--pre` обязан падать по другой причине — «handoff is locked». Транскрипт:

```text
$ git rev-parse HEAD
135f5fb  (docs(phase): hand control to add-journal-and-pages-navigation … ; планинг-сет = 0561abb)

$ pnpm check:phase-gate
MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k
GATE_STATUS: PASS

$ pnpm phase:pre
GATE_STATUS: FAIL
FAIL openspec/changes/add-journal-and-pages-navigation/evidence/pre-implementation-gate.json: missing pre review report
ELIFECYCLE  Command failed with exit code 1.
```

Аудит зелёный: control-рекорд прочитан целиком, обе scope-секции непустые, `BASE_COMMIT` валиден,
дрейфа относительно `0561abb` нет (изменённые после базы файлы — только
`docs/phase-control/CURRENT_PHASE.md`, он входит в `PROCESS_CONTROL_SCOPE`). Режим `--pre` падает
**ровно одной** находкой — отсутствием отчёта ревью, то есть fail-closed контроль жив и букинг
отчёта действительно является переходящим условием, а не формальностью.

## Средняя граница parity (не закрывается этим change)

Каталог `.reference/logseq` на этой машине пуст: закреплённый чекапт Logseq
(`be800f171172c259d4dd942346e4d247a0783738`, статус `PINNED` → сверка по
`upstream/baseline.json`) не развёрнут,
поэтому parity-набор падает по `UPSTREAM_PARSER_ORACLE_MISSING` / `UPSTREAM_CHECKOUT_MISMATCH`.
Это открытый env-gate из `docs/VERIFICATION-LEDGER.md`; change его не перевыпускает и не
переквалифицирует. Новых upstream-execution доказательств маршрутизация не производит: у
закреплённого upstream собственная схема адресации, граница не-эквивалентности регистрируется в
ledger (задача 4.2).

## Решения оператора, зафиксированные при постановке (2026-10-10)

- Routes: реальные пути через `history.pushState` + замкнутый allowlist оболочки (не hash).
- Пространства имён: разделение фильтром по признаку `:journal/date`, одна UUID-область сущностей,
  без миграции схемы и без отдельного типа сущности.
- Лента `/journal`: только непустые дни журнала, по убыванию даты.
- Ссылки на реальные страницы из журнала (со страницы и из блока) — план, вне объёма change.
- Process: гибрид — пункты 2 и 7 закрыты прямой правкой (`4920ee7`), пункты 1, 3, 4, 5, 6 идут
  через этот change с PRE PASS до production-правок.

## Раунд PRE-ревью 1 (2026-10-10): вердикт FAIL и закрытие mustFix

Свежее read-only ревью planning-сета (ревьюер — тот же класс модели, что и имплементент, по
операторской single-model политике `docs/PHASE-QUALITY-GATES.md`; ревьюер честно самоаттестован
как Qwen tier 2, `reviewerContext: fresh-read-only`) вынес **PRE FAIL** и четыре обязательных
дефекта планирования. PASS не букировался, production-правки не начинались. Проверка по коду
подтвердила главный контрпример ревьюера.

| mustFix | Суть | Где закрыто |
|---|---|---|
| MF-1 | Коллизия имени реальной страницы с датой существующего дня: `executePageCreate` переиспользует одноимённую страницу и возвращает `created: false` (`packages/graph-worker/src/portable-page-runtime.ts:12-17`), рантайм этот флаг выбрасывает (`packages/graph-worker/src/editor-runtime.ts:78-83`), `EditorReply` несёт только `snapshot`/`focus`/`offset` (`packages/domain/src/editor-protocol.ts:37`) — UI не отличает «создано» от «найдено», и задача «переход после создания» увела бы в `/pages/<uuid дня журнала>` | `design.md` D5 (правило: маршрут выводится из сорта страницы в пост-командном снапшоте; при коллизии — объяснение без смены адреса; порядок предпосылок `page.create` → `journal.open`), новый сценарий «Page creation cannot cross into the journal namespace» в дельте `tasks-journals`, задачи 1.3/2.5 |
| MF-2 | Поведение `/pages/<uuid>` для UUID дня журнала было не определено (описан только нерезолвляющийся маршрут) | `design.md` «Отказоустойчивость / stale»: содержимое дня под адресом `pages` не рендерится, объяснение со ссылкой на `/journal/<date>`, молчаливый редирект запрещён; усилен сценарий «Namespace addresses do not cross-resolve» |
| MF-3 | Часть сценариев дельт не имела назначенной проверяющей задачи («Namespace addresses do not cross-resolve», «Feed reading writes nothing», «Creation lands on the new address», «Modifier clicks keep native semantics») | `tasks.md`: новый раздел «Покрытие сценариев дельт проверяющими задачами» (таблица 36 строк «сценарий → задача»), тексты задач 1.1–1.5 дополнены, добавлена задача 1.6 (красная база) |
| MF-4 | Proposal обещал «никаких правок ожиданий», но hash остаётся носителем навигации в закрепленных e2e (`tests/e2e/journal.spec.ts:474`, комментарий `:472`; `tests/e2e/session-restore.spec.ts:243`, `:262`), а удаление резервной выборки `state.pages.find(...) ?? state.pages[0]` (`apps/web/src/main.tsx:105`) — наблюдаемое изменение поведения, а не перенос идентичности | `proposal.md` Impact: новая секция «Наблюдаемые изменения поведения вне новых маршрутов» + честная регистрация объёма правок тестов; `tasks.md`: задача 2.7 (перенос носителя) и уточнённая 2.6 |

Неблокирующие замечания того же ревьюера устранены попутно: перенумерованы якоря (после коммита
`673f481` сдвинулись строки `apps/desktop/src/main.ts` — фактически `41`/`115`/`119`/`105-107`;
в `editor-runtime.ts` — `146-156`/`170-178`/`142-143`; в `apps/web/src/main.tsx` счётчик `459`,
`nav` `460`, поисковый фильтр `431-432`); в `design.md` D8 исправлено «три сценария курса
календаря» на четыре; формулировка про `appType` приведена к «дефолт Vite, в конфиге не
переопределён»; out-of-scope про поиск сужен до «matching/ranking не меняется», потому что секция
«СТРАНИЦЫ» и есть поисковый список, которую правит задача 2.5; принято решение о первой секции
breadcrumb в ветке `/pages` («Страницы») вместо молчаливого «Журнал»; уточнено, что в
`tests/unit/desktop-policy-close-bounds-zoom.test.ts` строка `:82` — положительное ожидание,
`:83` — отрицательное.

Итог раунда: счетчики дельт пересчитаны командой после правок — `tasks-journals` 4 требования / 19
сценариев, `editor-ui` 2 / 11, `desktop-cli-runtime` 1 / 6, итого +7/+36
(`node -e` по `^### Requirement:` и `^#### Scenario:`); число items у
`openspec validate --all --strict` не меняется (`23 passed, 0 failed (23 items)`), потому что новые
сценарии добавлены в уже существовавшие ADDED-требования. Планинг-сет не амендится: `BASE_COMMIT`
control-рекорда указывает на коммит `0561abb`, и его переписывание сделало бы запись невалидной —
ремонт идёт отдельным коммитом внутри `PROCESS_CONTROL_SCOPE`, после чего SHA-256 замороженного
набора пересчитаны машинно (прошлая выдача хешей недействительна).
