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
