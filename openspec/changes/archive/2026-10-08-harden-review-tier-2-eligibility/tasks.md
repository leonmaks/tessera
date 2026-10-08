# Tasks

Порядок (по `docs/PHASE-QUALITY-GATES.md` и AGENTS.md): BDD → красный едит/property-тест → причина,
зафиксированная исполненным доказательством → минимальная правка → соседние suites → parity-граница →
полная проверка → POST-ревью и архив. Никакой assert, fixture, допуск, seed, baseline или gate-отчёт не
ослабляется и не перемаркировывается ради зелёного. Это process-control carrier по решению оператора
(«Объём правки: Глобально, все фазы»), зафиксированному в
`evidence/operator-review-tier-decision-2026-10-08.md`.

Count provenance: все числа прогонов замериваются в ходе исполнения, базовые линии не цитируются из
журнала. `PHASE_POLICY[*].review` для всех фаз и CONTROL меняется с `DEEPSEEK` (tier 3) на `QWEN`
(tier 2); механизмы fail-closed сохраняются неизменными.

## 0. Control handoff и PRE (до любой правки production-скрипта)

- [x] 0.1 Зафиксировать передачу управления: `ACTIVE_CHANGE: harden-review-tier-2-eligibility`,
      `ACTIVE_PHASE: CONTROL` (по образцу `qualify-release-scope-evidence`), `PHASE_STATUS: PLANNING`,
      `BASE_COMMIT: adf941bec1b18dfe8f5ab3593a96b8683c14d94d` (коммит планиствующего набора
      `fix-rich-save-boundary-and-layout`), `IMPLEMENTATION_MODEL`/`TEST_FIX_MODEL` =
      DeepSeek-V4-Flash-0731-262k (CONTROL policy), `REVIEW_MODEL: Qwen3.8-Flash-Next-262k` (изменяемое
      этим change поле), `IMPLEMENTATION_SCOPE` = `scripts/phase-quality-gate.mjs`,
      `tests/unit/phase-quality-gate.test.ts`, `tests/bdd/features/phase-quality-gates.feature`,
      `tests/bdd/steps/phase-quality-gates.steps.ts`, `openspec/specs/phase-quality-gates/**`;
      `PROCESS_CONTROL_SCOPE` включает `docs/phase-control/CURRENT_PHASE.md`,
      `docs/VERIFICATION-LEDGER.md`, `docs/PHASE-QUALITY-GATES.md`, `docs/workflow-models.md`, `AGENTS.md`,
      `openspec/changes/harden-review-tier-2-eligibility/**`, будущий архивный путь и
      `openspec/changes/fix-rich-save-boundary-and-layout/**` только как read-only pass-through.
      Секвенирование: этот carrier временно активен; `fix-rich-save-boundary-and-layout` возвращается к
      активному статусу после архивации этой policy-правки (см. задачу 3.3), а его секция control-рекорда
      восстанавливается из коммита adf941b.
      Измеренное состояние сразу после переключения (оно и есть красная база этого change):
      `pnpm check:phase-gate` → `GATE_STATUS: FAIL` с `MODEL_SWITCH_REQUIRED: independent review requires
      DeepSeek-V4-Flash-0731-262k or stronger`, потому что `PHASE_POLICY[*].review` ещё tier 3.
      Verify: `pnpm exec openspec validate --all --strict` остаётся валидным; находка гейта — ровно
      `MODEL_SWITCH_REQUIRED` по review, без прочих.
- [x] 0.2 Получить свежее read-only PRE-ревью с честной самоаттестацией класса ревьюера; ревьюер обязан
      быть не ниже нового требования (tier 2) по `modelTier`. Записать
      `evidence/pre-implementation-gate.json` с SHA-256 замороженного набора планирования и перейти к
      `PHASE_STATUS: IMPLEMENTATION`, обновив после флипа только SHA-записи отпечатков.
      Verify: `node scripts/phase-quality-gate.mjs --pre` → `GATE_STATUS: PASS` на PLANNING, затем
      `node scripts/phase-quality-gate.mjs --audit` → `GATE_STATUS: PASS`.

## 1. Красная базовая линия: поведение раньше правки

- [x] 1.1 Обновить юнит-тесты `tests/unit/phase-quality-gate.test.ts`: новые сценарии «tier-2 свежий
      read-only ревьюер принимается» и «REVIEW_MODEL ниже tier 2 даёт MODEL_SWITCH_REQUIRED», чтобы
      проверить, что требование действительно переключается на tier 2. Проверить красный статус до
      правки скрипта.
      Verify: `pnpm test -- tests/unit/phase-quality-gate.test.ts` — красный с ожидаемой причиной.
- [x] 1.2 Аналогичный красный сценарий BDD в `tests/bdd/features/phase-quality-gates.feature`
      (тег `@phase-quality-gates`).
      Verify: `pnpm test:bdd --tags @phase-quality-gates` — красный с ожидаемой причиной.

## 2. Причина зафиксирована, минимальная правка

- [x] 2.1 По D1 изменить `PHASE_POLICY[*].review` и `PHASE_POLICY.CONTROL.review` с `DEEPSEEK` на `QWEN`
      в `scripts/phase-quality-gate.mjs`. `MODELS` не трогать: `QWEN`/`DEEPSEEK`/`STRONGER` остаются в
      реестре для legacy-парсинга и `>=`-сравнений.
      Verify: `pnpm test -- tests/unit/phase-quality-gate.test.ts` → зелёный; `pnpm test:bdd --tags @phase-quality-gates` → зелёный.
- [x] 2.2 Синхронизировать главный spec `phase-quality-gates` с MODIFIED-дельтой.
      Verify: `pnpm exec openspec sync-specs` не требуется (архивация синхронизирует); вместо этого
      `pnpm exec openspec validate harden-review-tier-2-eligibility --strict` → 0 errors.
      Закрыто архивацией: sync применил `+1 added / ~1 modified`, оба требования сверены побайтово с
      дельтой до фиксации (`LITERAL INTEGRITY OK (2 reqs)`), validate после архива 23 passed / 0 failed.

## 3. Соседние suites, полная проверка и возврат активности

- [x] 3.1 Прогнать полный скриптовый набор и boundary-проверку против регрессии.
      Verify: `pnpm test && pnpm check:boundaries && pnpm typecheck`.
- [x] 3.2 Parity-граница: `pnpm test:parity` — единственное ожидаемое падение
      `UPSTREAM_PARSER_ORACLE_MISSING`; ни один test double не переведён в compatible.
- [ ] 3.3 Секвенирование: после архивации этой policy-правки вернуть `ACTIVE_CHANGE` на
      `fix-rich-save-boundary-and-layout` (восстановить его control-рекорд и scope-записи), чтобы
      следующий carrier мог забронировать PRE с новым (tier-2) REVIEW_MODEL. Правка скрипта при этом
      остаётся (глобальная), она покрыта `PROCESS_CONTROL_SCOPE` и не требует повторного PRE.
      Verify: `pnpm check:phase-gate` на восстановленном состоянии — PASS (после бронирования PRE).
      Исполняется постархивной секвенцией (вне зафиксированных отпечатков PRE/POST-отчётов): control-рекорд
      возвращается следующим коммитом после архивного набора, с восстановленными из adf941b
      scope-секциями, свежим BASE_COMMIT и `REVIEW_MODEL: Qwen3.8-Flash-Next-262k`; факт и замер гейта
      зафиксированы в `docs/VERIFICATION-LEDGER.md` («Closure (2026-10-08)») — сам чекбокс здесь
      остаётся снятым, потому что на момент фиксации архивного набора действие ещё не исполнено.

## 4. Доказательства и документы

- [x] 4.1 Записать красные и зелёные транскрипты в
      `evidence/implementation-run-2026-10-08.md`, включая команды и вывод каждого замера.
      Verify: файл существует и содержит и красные, и зелёные прогоны разделов 1–3.
- [x] 4.2 Обновить `docs/VERIFICATION-LEDGER.md` и `docs/PHASE-QUALITY-GATES.md`,
      `docs/workflow-models.md`, `AGENTS.md`: зафиксировать tier-2 floor review policy с сылкой на
      операторское решение. Никаких новых upstream-claim'ов; `UPSTREAM_PARSER_ORACLE_MISSING` не
      трогать.
      Verify: `pnpm check:specs` OK; `docs/COMPATIBILITY-MATRIX.md` без изменений.

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 Полная проверка. Verify: `pnpm verify` (boundaries, specs, phase-gate audit, typecheck, тесты)
      с единственным разрешённым падением парсерного оракула.
- [x] 5.2 Валидация OpenSpec. Verify: `pnpm exec openspec validate --all --strict` — 0 errors, 0 warnings.
- [x] 5.3 OpenSpec Verify статуса change и переход к `PHASE_STATUS: VERIFICATION`, после флипа — обновление
      только SHA-записей в существующих отчётах.
      Verify: `pnpm exec openspec status --change harden-review-tier-2-eligibility`.
- [x] 5.4 Свежее POST-ревью (не ниже tier 2) и машиный пост-гейт. Verify: `pnpm phase:post` → `GATE_STATUS: PASS`.
- [x] 5.5 Архивация с проверкой дословной целостности синхронизированных требований.
      Verify: `pnpm exec openspec archive harden-review-tier-2-eligibility --yes` и
      `pnpm exec openspec validate --all --strict`.
      Исполнено 2026-10-08: archive как `2026-10-08-harden-review-tier-2-eligibility` (+1 added / ~1 modified);
      оба синхронизированных требования сверены побайтово с дельтой (`LITERAL INTEGRITY OK (2 reqs)`);
      `openspec validate --all --strict` после архива — 23 passed / 0 failed.

## Explicitly out of scope (здесь не чинить)

- Не открывается доступ к tier-3/4 ревьюеру там, где его честно нет: policy лишь снижает пол до честно
  доступного класса, не создаёт ревьюера и не ослабляет fail-closed механику.
- Продуктовая функциональность (`fix-rich-save-boundary-and-layout`) здесь НЕ реализуется; этот carrier
  только правит гейт и возвращает активность после архивации.
- Синхронизация, remote-API поверхность, persistence-миграции — не затрагиваются.