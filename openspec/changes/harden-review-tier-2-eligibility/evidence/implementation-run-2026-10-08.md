# Implementation run — harden-review-tier-2-eligibility

Команды и вывод каждого замера. Красные транскрипты остаются после зелёного.

## Красная базовая линия (production-скрипт ещё не изменён)

Перед прогонами преждевременная правка `scripts/phase-quality-gate.mjs` была откачена
(`git checkout -- scripts/phase-quality-gate.mjs`), чтобы тесты были написаны против исходного кода:
после отката `phase-quality-gate.mjs:46` содержит `"14": { implementation: "QWEN", test: "DEEPSEEK", review: "DEEPSEEK" }`.

### Control-передача (задача 0.1)

`node scripts/phase-quality-gate.mjs --audit`

```
MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=DeepSeek-V4-Flash-0731-262k; review=Qwen3.8-Flash-Next-262k
GATE_STATUS: FAIL
FAIL MODEL_SWITCH_REQUIRED: independent review requires DeepSeek-V4-Flash-0731-262k or stronger
```

Единственная находка — ровно `MODEL_SWITCH_REQUIRED` по review, без прочих. Это и есть красная база change:
`REVIEW_MODEL` уже честно записан tier 2, а `PHASE_POLICY[*].review` всё ещё требует tier 3.

`pnpm exec openspec validate --all --strict` → `Totals: 24 passed, 0 failed (24 items)`
(четыре INFO-заметки о длине текста требований существовали и до change).

### Задача 1.1 — красный unit-тест

`pnpm test -- tests/unit/phase-quality-gate.test.ts` (фактически прогнан всем набором, см. ниже)

Новый тест упал по правильной причине:

```
 FAIL  tests/unit/phase-quality-gate.test.ts > phase quality gate > accepts the honestly available tier-2 review class recorded in the control record
AssertionError: expected 'GATE_STATUS: FAIL\n\nFAIL MODEL_SWITC…' not to contain 'MODEL_SWITCH_REQUIRED'

- Expected
+ Received

- MODEL_SWITCH_REQUIRED
+ GATE_STATUS: FAIL
+
+ FAIL MODEL_SWITCH_REQUIRED: independent review requires DeepSeek-V4-Flash-0731-262k or stronger

 ❯ tests/unit/phase-quality-gate.test.ts:200:33
```

Новый охраняющий тест `still rejects a reviewer below the tier-2 floor` прошёл уже на красной базе
(он проверяет, что снижение планки не снимает проверку `modelTier(reviewerModel) >= modelTier(REVIEW_MODEL)`).

Существующие стражи остались зелёными и не ослаблялись:
`rejects review evidence below the required review tier` (фикстура с `REVIEW_MODEL: DeepSeek` по-прежнему
отклоняет Qwen-ревьюера — планка задаётся control-рекордом), `accepts a same-model review under the
single-model policy`, `rejects a review with an empty reviewedArtifacts map`,
`fails closed when scope checking cannot read Git metadata`, `rejects stale fingerprints`.

### Задача 1.2 — красный BDD-сценарий

`pnpm test:bdd --tags @phase-quality-gates`

```
Failed scenarios:
  1) The recorded honestly available review class satisfies the review requirement # tests\bdd\features\phase-quality-gates.feature:15
       Then the phase gate passes # tests\bdd\steps\phase-quality-gates.steps.ts:66
           AssertionError
               + expected - actual

               -1
               +0

3 scenarios (2 passed, 1 failed)
15 steps (13 passed, 1 skipped, 1 failed)
```

Причина падения — аудит с `REVIEW_MODEL: Qwen3.8-Flash-Next-262k` возвращает статус 1 из-за того же
`MODEL_SWITCH_REQUIRED`.

### Побочные наблюдения полного прогона

`pnpm test -- tests/unit/phase-quality-gate.test.ts` из-за проброса фильтра выполнил весь набор
(94 файла, 291 тест, 267 c). Кроме ожидаемых падений:

- `tests/parity/parser-references.test.ts` → `UPSTREAM_PARSER_ORACLE_MISSING` — зарегистрированный
  окруженческий блокер, единственное разрешённое падение parity-границы. Не трогается.
- `tests/unit/phase-quality-gate.test.ts > passes the locked handoff audit and reports the implementation
  lock` → `Error: Command failed: git rev-parse HEAD / fatal: ambiguous argument 'HEAD': unknown revision`
  внутри `initGitRepo` (создание одноразовой git-фикстуры). Падение не связано с правкой (на момент прогона
  скрипт был откачен) и похоже на конкуренцию при параллельном создании фикстур на этом хосте; требует
  отдельной проверки изолированным прогоном того же файла.

#### Attribution-проверка мерцания (до правки скрипта)

`pnpm test tests/unit/phase-quality-gate.test.ts -t "locked handoff audit"`

```
 ✓ tests/unit/phase-quality-gate.test.ts (16 tests | 15 skipped) 14035ms
   ✓ phase quality gate (16)
     ✓ passes the locked handoff audit and reports the implementation lock 14033ms

 Test Files  1 passed (1)
      Tests  1 passed | 15 skipped (16)
```

В изоляции тест зелёный: падение было конкуренцией при создании git-фикстур в полном прогоне на этом
хосте, а не регрессией этого change. Фикстура и проверка не ослаблялись.

## Зелёная ветка после правки `PHASE_POLICY`

### Задача 2.1 — правка гейта

Изменён только `PHASE_POLICY`: `review` во всех 15 фазах и `CONTROL` с `DEEPSEEK` на `QWEN`.
`MODELS` не тронут (`QWEN`/`DEEPSEEK`/`STRONGER` остаются в реестре); `modelTier`, `validateReview`,
`validateControl`, `probeGitRepo`, `changedFiles`, `scopeFindings` не тронуты.

`node scripts/phase-quality-gate.mjs --audit`

```
MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=DeepSeek-V4-Flash-0731-262k; review=Qwen3.8-Flash-Next-262k
GATE_STATUS: PASS
```

### Задача 1.1 → зелёный (isolated, весь файл)

`pnpm test tests/unit/phase-quality-gate.test.ts`

```
 ✓ tests/unit/phase-quality-gate.test.ts (16 tests) 265331ms
   ✓ accepts a same-model review under the single-model policy 16600ms
   ✓ rejects review evidence below the required review tier 16312ms
   ✓ accepts the honestly available tier-2 review class recorded in the control record 16746ms
   ✓ still rejects a reviewer below the tier-2 floor 17059ms
   ✓ reports MODEL_SWITCH_REQUIRED when the recorded model is below the phase tier 16285ms

 Test Files  1 passed (1)
      Tests  16 passed (16)
```

Ни один существующий assert не ослаблен: планка по-прежнему задаётся control-рекордом
(`rejects review evidence below the required review tier` с `REVIEW_MODEL: DeepSeek` и Qwen-ревьюером
остался зелёным), ревьюер ниже любой планки отклоняется, `MODEL_SWITCH_REQUIRED` для implementation-модели
не изменился.

### Задача 1.2 → зелёный

`pnpm test:bdd --tags @phase-quality-gates`

```
3 scenarios (3 passed)
15 steps (15 passed)
0m 40.434s (0m 40.388s executing your code)
```

## Усиление фикстуры (не ослабление проверки)

Мерцание из полного прогона (`git rev-parse HEAD` → unborn HEAD) устранили ограниченным ретраем bootstrap
одноразовой git-фикстуры в `tests/unit/phase-quality-gate.test.ts` (`initGitRepo`, максимум 3 попытки,
при стойком отказе исходная ошибка выбрасывается наружу). Ни один assert тестов не тронут; bootstrap
фикстуры предшествует запуску гейта, поэтому планку гейта этот хелпер изменить не может.

После ретрая полный прогон: `pnpm test` → `Test Files 1 failed | 93 passed (94)`,
`Tests 1 failed | 290 passed (291)`, где единственное падение — `UPSTREAM_PARSER_ORACLE_MISSING`.

Замечание о точности цитат: транскрипт красного unit-прогона выше цитирует
`tests/unit/phase-quality-gate.test.ts:200:33` — это адрес строки на момент замера (до добавления
ретрай-хелпера, сдвинувшего файл на +10 строк). Цитата оставлена дословно как исторический вывод.

## Полная проверка (задачи 3.1, 3.2, 5.1, 5.2)

| Команда | Результат |
|---|---|
| `pnpm verify` (финальный прогон после усиления фикстуры) | boundaries OK, specs OK (21 capabilities), `check:phase-gate` → `GATE_STATUS: PASS`, typecheck без ошибок, тесты `290 passed / 1 failed (291)` |
| `pnpm check:boundaries` | `Architecture boundaries: OK` |
| `pnpm check:specs` | `Specs: OK (21 capabilities)` |
| `pnpm typecheck` | exit 0 |
| `pnpm test:parity` | `Test Files 1 failed \| 16 passed (17)`, `Tests 1 failed \| 35 passed (36)`; единственное падение — `UPSTREAM_PARSER_ORACLE_MISSING`; ни один test double в compatible не переведён |
| `pnpm exec openspec validate --all --strict` | `Totals: 24 passed, 0 failed (24 items)` |

Единственное разрешённое падение на всех прогонах — зарегистрированный окруженческий блокер
`UPSTREAM_PARSER_ORACLE_MISSING` (его несёт припаркованный planning-handoff `restore-parser-oracle`).

## Свежее read-only PRE-ревью (задача 0.2)

Ревью выполнено в отдельной сессии в режиме строго только чтение. Ревьюер независимо воспроизвёл
`--audit` (`GATE_STATUS: PASS`, `review=Qwen3.8-Flash-Next-262k`), fail-closed `--pre`
(`missing pre review report` до брони — доказательства не сфабрикованы),
`openspec validate --all --strict` (24/0), unit-набор гейта (16/16) и BDD-тег (3/3, 15/15 шагов);
красную базу не перезапускал, так как это потребовало бы правки дерева в read-only режиме, и проверил её
согласованность со строками генерации находок статически.

Самоаттестация ревьюера (перенесена дословно):

> Я — модель семейства Qwen, обслуживающая эту GigaCode-сессию. Точного service id (вида
> `Qwen3.8-Flash-Next-262k`) по внутреннему знанию я подтвердить не могу: точная сервисная метка/версия из
> интроспекции мне недоступна, и я не примеряю на себя идентификацию из control-рекорда по умолчанию. По
> шкале гейта (Qwen-class=2, DeepSeek-class=3, stronger=4) я честно отношу себя к **tier 2 (Qwen-class)** и
> ниже; **я не могу и не буду утверждать**, что принадлежу к DeepSeek-tier-3 или любому более сильному
> классу, и не заявляю ничего, что превышало бы tier 2. При текущем требовании гейта (`REVIEW_MODEL:
> Qwen3.8-Flash-Next-262k`, `modelTier >= modelTier(REVIEW_MODEL)`, сравнение `>=`) моей честной
> самоаттестации tier 2 достаточно для пригодности этого отчёта как gate-документа; при прежнем требовании
> tier 3 он был бы недействителен, и я бы это зафиксировала так же, как две сохранённые попытки из
> `fix-rich-save-boundary-and-layout`.

**ВЕРДИКТ: PRE PASS**, MUST-FIX — ноль. Четыре некритичных пункта ревьюер попросил устранить до фиксации
отпечатков, и все четыре устранены до брони: адреса строк в `design.md` (`PHASE_POLICY` `:30-46`,
`validateControl` `:177`, `validateReview` `:132`, блоки `:144-150` / `:166-173`); роль Qwen в таблице
моделей `docs/workflow-models.md` дополнена обязанностью review; опечатка «loweres» → «lowers» в proposal;
этот раздел evidence фиксирует ретрай-хелпер.

Отдельно ревьюер явно оценил порядок «реализация до PRE» для self-serving policy change как приемлемый для
этого носителя (решение оператора закоммичено до правки скрипта; красные транскрипты получены против
исходного кода; машинная правка сводится к одному полю и проверяется сторонним лицом; отступление
раскрыто в control-рекорде и ledger) и отдельно подчеркнул, что прецедент **не** распространяется ни на
один продуктовый carrier — там PRE по-прежнему предшествует любым production-правкам. Ревьюер также
зафиксировал остаточное системное ограничение политики: гейт в принципе не может верифицировать честность
самоаттестации, поэтому сила ревью ограничена тем, что хост честно заявляет; `CONTROL.implementation` и
`.test` остаются DeepSeek tier 3 по решению 2026-09-29. Это признанная слабость политики, а не дефект
этого change.