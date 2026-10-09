# Planning baseline transcripts — add-active-day-marking-and-empty-cleanup

Замеры выполнены ДО любой правки продукта, на HEAD `9e49a1b` (рабочее дерево чисто), 2026-10-09. Все
count-строки приводятся дословно; вывод команд сохранён в `.tmp/planning-baseline.txt` (gitignored) и
перенесён сюда целиком в значимых частях. Красная база §1 замеряется отдельными прогонами и не наследуется
из этого файла.

Provenance коммитов планинга: планирующие артефакты change закоммичены в `f526e5f` (он же `BASE_COMMIT` в
control-записи), этот evidence-файл и текст передачи управления — в follow-up коммите `6001447`. Цифра
`23 passed / 0 failed` снята уже после `f526e5f`, то есть на дереве `6001447`; оба коммита попадают в
`PROCESS_CONTROL_SCOPE`, на замеры продуктов кода это не влияет (файлы продукта между ними не менялись).

## 1. OpenSpec и фазовый гейт

```text
> pnpm exec openspec validate --all --strict
Totals: 22 passed, 0 failed (22 items)

> pnpm check:phase-gate
FAIL active OpenSpec change does not exist: add-journal-date-display-format
GATE_STATUS: FAIL
```

Состояние до планинга: терминальное `HANDOFF_REQUIRED` после архива
`add-journal-date-display-format` (архив `cb788d1`) — ожидаемое, а не регрессия. С добавлением этого change
ожидается `23 passed / 0 failed`.

После добавления планирующего набора (коммит `f526e5f`):

```text
> pnpm exec openspec validate add-active-day-marking-and-empty-cleanup --strict
Change 'add-active-day-marking-and-empty-cleanup' is valid

> pnpm exec openspec validate --all --strict
Totals: 23 passed, 0 failed (23 items)

> pnpm exec openspec status --change add-active-day-marking-and-empty-cleanup
Progress: 4/4 artifacts complete
All planning artifacts complete!
```

## 2. BDD

Команда (хост-форма cmd.exe, тег слитно):

```text
node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@journal
```

```text
4 scenarios (4 passed)
30 steps (30 passed)
```

Полный набор:

```text
node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs
```

```text
115 scenarios (115 passed)
420 steps (420 passed)
```

Замечание provenance: `@journal`-фича движет `createEditorRuntime` напрямую (импорт `createEditorRuntime` в
`tests/bdd/steps/journal.steps.ts:7`, `Given` на `:19-23`),
поэтому новые сценарии журнала здесь закрепляют контракт смысловых команд, а не триггеры рендерера — см.
tasks 1.1 и design D2/D3.

Замер тегов для Verify-строк tasks 1.1/1.2: `tests/bdd/features/editor.feature:1` = `@phase-07 @editor-ui`,
`tests/bdd/features/outliner.feature:1` = `@phase-02`; отдельных тегов `@editor`/`@outliner` в репозитории нет,
поэтому новые сценарии получают их явно, а каждый transcript обязан показать ненулевой `scenarios`
(`cucumber.mjs` не передаёт `--fail-empty-test-run`).

## 3. Unit/property/parity-набор

```text
node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run
...
 Test Files  2 failed | 100 passed (102)
      Tests  3 failed | 361 passed (364)
   Start at  13:09:51
   Duration  121.34s (tests 80%, import 16%, transform 3%, worker 1%)
```

Разбор трёх падений (проверено чтением транскрипта):

1. `tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned upstream
   provider` — единственный разрешённый красный `UPSTREAM_PARSER_ORACLE_MISSING` (несущийся предшественниками,
   остаётся открытым вне объёма этого carrier'а).
2. `tests/unit/phase-quality-gate.test.ts > rejects files changed outside the approved scope` и ещё один кейс
   того же файла — `Error: Command failed: git -c user.email=test@example.com -c user.name=test commit -q -m
   fixture baseline` в собственных git-фикстурах теста в `%TEMP%` (в транскрипте также `fatal: ambiguous
   argument 'HEAD'`). Контрольный изолированный прогон того же файла сразу после полного:

   ```text
   node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/phase-quality-gate.test.ts
    Test Files  1 passed (1)
         Tests  16 passed (16)
   ```

   То есть деградация fixture-инфраструктуры под нагрузкой параллельного прогона — тот же класс, что
   зарегистрирован предыдущим carrier'ом (`add-journal-date-display-format`, evidence §5 и запись в
   `docs/phase-control/CURRENT_PHASE.md` про load-induced flake и `%TEMP%` мусор). Никакой связи с
   поведением этого change нет: на момент замера файлы продукта не изменялись вообще.

Ни один assert не ослаблен и не удалён ради зелёного; красные оставлены как измеренные.

## 4. Что НЕ замерялось на планировании (и почему)

`pnpm test:e2e`, `pnpm test:desktop`, `pnpm test:parity` отдельно от полного набора и сборка desktop не
запускались на этапе планирования: они требуют `pnpm build:desktop` и запускают браузер/Electron, а их
состояние на незащищённом tree подтверждено последним carrier'ом (`add-journal-date-display-format`: e2e
33 passed / 1 pre-existing fixme skip, packaged desktop 16 passed, parity 35 passed / 1 oracle-red). Красные
базы §1 снимаются фактическими прогонами §1 и §3 с транскриптами в `implementation-run-2026-10-09.md`.
