# Tasks

Порядок (docs/PHASE-QUALITY-GATES.md, AGENTS.md): BDD → красный unit/property/e2e/desktop → причина,
зафиксированная исполненным доказательством → минимальная правка по D1–D5 → соседние suites →
parity-граница → полная проверка → POST и архив. Никакой assert, fixture, допуск, seed, baseline или
gate-отчёт не ослабляется ради зелёного. Если доказательство вынесет корень дефекта за пределы D1–D5
(packages/graph-worker, packages/domain, packages/outliner), это STOP с поправкой design и новым PRE.

Count provenance (замерено при планировании на HEAD 0b28a6f): electron `-g "close"` → 3 passed;
`pnpm test:parity` → 35 passed / 1 failed (единственный фейс UPSTREAM_PARSER_ORACLE_MISSING);
полный BDD предыдущего carrier'а → 111 scenarios / 398 steps; `openspec validate --all --strict` до этого
change → 23 passed / 0 failed. Хост-формы Verify: `pnpm test <файл>` БЕЗ голого `--` (голый `--` ломает
фильтрацию в cmd.exe); тег cucumber — слитно `--tags=@<tag>`; перед electron/e2e-прогонами после правок
apps/web — `pnpm build:desktop`; packaged-desktop-тесты требуют `pnpm package:desktop`.

Evidence convention: красные и зелёные транскрипты — в
`openspec/changes/add-autosave-session-restore-zoom/evidence/implementation-run-2026-10-08.md`;
доказательства не оставлять только в volatile `%TEMP%` (урок POST-ревью fix-rich carrier'а): критичные
транскрипты копируются в evidence-файл.

## 0. Control handoff и PRE (до любой production-правки)

- [x] 0.1 Зафиксировать передачу управления в `docs/phase-control/CURRENT_PHASE.md`:
      `ACTIVE_CHANGE: add-autosave-session-restore-zoom`, `ACTIVE_PHASE: 11`, `PHASE_STATUS: PLANNING`,
      `BASE_COMMIT:` HEAD на момент передачи (archive-коммит 0b28a6f или новее),
      `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k`, `TEST_FIX_MODEL: Qwen3.8-Flash-Next-262k`,
      `REVIEW_MODEL: Qwen3.8-Flash-Next-262k` (честный self-attestation floor после
      archive/2026-10-08-harden-review-tier-2-eligibility; записанные значения — операторное назначение по
      прецеденту fix-rich-save-boundary-and-layout, ревьюеры не аттестуют идентичность реализатора);
      `IMPLEMENTATION_SCOPE` = `apps/web/src/**`, `apps/desktop/**`, `packages/desktop-cli-runtime/**`,
      `tests/**`; `PROCESS_CONTROL_SCOPE` дополнительно = `docs/phase-control/CURRENT_PHASE.md`,
      `docs/VERIFICATION-LEDGER.md`, `openspec/changes/add-autosave-session-restore-zoom/**`, будущий
      архивный путь `openspec/changes/archive/2026-10-08-add-autosave-session-restore-zoom/**` и
      `openspec/specs/desktop-cli-runtime/**`, `openspec/specs/editor-ui/**` — только для sync при
      архивации. Замечание: `ACTIVE_PHASE: 11` называет главный изменяемый контрактный surface
      (desktop-cli-runtime); autosave использует существующий editor-ui контракт без новых механизмов
      phase-14. Verify: `pnpm check:phase-gate` PASS на PLANNING; `pnpm exec openspec validate --all --strict`
      остаётся валидным.
- [x] 0.2 Свежее read-only PRE-ревью (честная самоаттестация ≥ REVIEW_MODEL tier), букинг
      `evidence/pre-implementation-gate.json` с SHA-256 замороженного планирующего набора + CURRENT_PHASE.md,
      затем `pnpm phase:pre` → GATE_STATUS: PASS и флип `PHASE_STATUS: IMPLEMENTATION` с обновлением только
      SHA-записей CURRENT_PHASE.md/tasks.md в отчётах. Проверить fail-closed: до букинга `--pre` обязан
      падать ровно находкой missing pre review report.

## 1. Красная базовая линия: поведение раньше кода

- [x] 1.1 BDD (`tests/bdd/features/desktop-cli-runtime.feature`): «Edits persist without any confirmation
      when typing pauses», «Closing acknowledges pending work and exits without a prompt», «Relaunch restores
      page, selection and drafts», «Ctrl+wheel zoom survives restart» — observable-behavior формулировки;
      зарегистрировать шаги; прогон жёлтым/красным по правильной причине.
      Verify: `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@desktop-cli-runtime`
- [x] 1.2 Unit-красные: чистые хелперы — `closeAfterFlush`, `sanitizeWindowBounds` (мусор/границы/JSON-устойчивость),
      `nextZoom`/`clampZoom` (клампы 0.5–2.0, шаг, направление), session codec (round-trip, фильтрация
      отсутствующих uuid, деградация на мусоре). Размещение: `tests/unit/session-codec.test.ts`,
      `tests/unit/desktop-policy-close-bounds-zoom.test.ts`, `tests/unit/settings-zoom.test.ts`.
      Verify: `pnpm test tests/unit/session-codec.test.ts`, `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts`,
      `pnpm test tests/unit/settings-zoom.test.ts`
- [x] 1.3 Property (`tests/property/`): fast-check round-trip session payload ↔ storage string с фильтрующими
      инвариантами (никаких неизвестных uuid после decode; zoom всегда внутри границ после clamp любой
      последовательности). Verify: `pnpm test:property`
- [x] 1.4 e2e-красные (web-шейлы браузера, общие графы конфига): `autosave.spec.ts` — набрал текст, ничего не
      сохранял явно → статус «Все изменения сохранены» без нажатий, reload сохраняет контент; ручная дорожка
      Ctrl+Enter не даёт двойного коммита (snapshot revision delta == 1); `session-restore.spec.ts` — страница+
      выбор+развёрнутый блок+scroll восстанавливаются после reload; черновик mid-edit переживает перезагрузку
      и сам коммитится; `stale-session.spec.ts` — сохранённая страница удалена другим клиентом → валидная
      деградация без alert; зум: ctrl+wheel меняет CSS zoom корня и persist в settings; адресный клавиатурный
      зум Ctrl++/Ctrl+-/Ctrl+0 даёт тот же уровень, что ctrl+wheel (иначе roles→handlers молча снимет
      горячие клавиши: сегодня `grep zoom tests/**` = 0 защит). Отдельный red-набор
      существующих guard-тестов не трогает: диалог-тесты electron перемаркировываются в 1.6, а не удаляются.
      Verify: `pnpm test:e2e tests/e2e/autosave.spec.ts` (+ session-restore/stale-session/zoom файлами)
- [x] 1.5 Desktop electron-красные: нет диалога при закрытии (dirty-контент → приложение выходит, файл графа
      содержит текст); reject-случай (fetch-shim 500, как в существующем close-тесте) → окно остаётся +
      объяснение + повтор закрывает после починки; bounds persist: setBounds → закрыть → перезапуск → getBounds
      совпал; zoom persist: выставленный CSS zoom → перезапуск → тот же уровень; экспорт побайтово идентичен
      при двух уровнях зума. Размещение: `tests/desktop/close-autosave.spec.ts`,
      `tests/desktop/session-zoom.spec.ts` (существующие 3 close-теста — базовая линия зелёной обязана
      остаться до правок, кроме случаев, прямо отменяющих диалог: их переписать по новому контракту).
      Verify: `pnpm exec playwright test --config playwright.electron.config.ts -g "close"`,
      `pnpm exec playwright test --config playwright.electron.config.ts -g "session"`
- [x] 1.6 Удаление потребителей снятого close-контракта — ВСЕ sites перечислены заранее (PRE-ревью
      add-autosave mustFix 2), правка по этому списку, а не импровизацией посреди реализации:
      (a) `tests/unit/desktop-lifecycle.test.ts:13-18` — unit на `closeDecision(save|cancel|discard)`
          («allows close only after successful save or explicit discard») переписать под `closeAfterFlush`
          (saved=true → true; saved=false → false); остальные case файла не трогать;
      (b) `tests/bdd/features/electron-desktop.feature` Scenario Outline «Closing cannot silently lose a
          draft» (4 примера save/cancel/discard) — переписать таблицу Examples под новый контракт
          (dirty → auto-commit → exit; reject → stay open + explanation), строки discard убрать как
          снятую продуктовую поверхность;
      (c) `tests/bdd/steps/electron-desktop.steps.ts:34` спавнит
          `playwright test --config playwright.electron.config.ts -g <строка Examples "close:…">` —
          заголовки новых electron-тестов СОХРАНЯЮТ префикс `close:` (инвариант), либо таблица правится
          синхронно с (b); красная @electron-desktop acceptance-строка без плана недопустима.
      Существующие electron-тесты, ожидающие диалог (включая `close: failed save keeps draft, cancel stays
      open, explicit save survives restart`), переписываются под новый контракт (dirty → auto-commit → exit;
      failed → stay open with explanation). Это реализация product-решения proposal, а не ослабление:
      каждый удалённый сценарий диалога имеет замещающий сценарий авто-пути в 1.5. Красные транскрипты
      обоих видов сохраняются.
      Verify: как в 1.5; плюс `pnpm test tests/unit/desktop-lifecycle.test.ts` и BDD-тег @electron-desktop.

## 2. Причина зафиксирована, минимальная правка (D1–D5)

- [x] 2.1 D1: debounce-autosave в `apps/web/src/main.tsx` (~700 ms idle через существующую очередь `actions`),
      without-new-command-kinds; unload-guard только для reject-состояния. Никаких изменений схемы/воркера.
      Verify: `pnpm test:e2e tests/e2e/autosave.spec.ts`
- [x] 2.2 D2: диалог-фри close в `apps/desktop/src/main.ts` + `closeAfterFlush` в desktop-policy; inform-диалог
      при отказе; preload/replySchema без изменений протокола.
      Verify: `pnpm exec playwright test --config playwright.electron.config.ts -g "close"`
- [x] 2.3 D3: `apps/web/src/session.ts` codec + запись/восстановление (pageId, collapsed, selected, maxBlock,
      scrollY, focus, drafts), миграция legacy collapsed, pagehide-sync; round-trip проверка записи на
      pagehide (переполнение localStorage-квоты не должно молча ломать заявленное one-to-one — деградацию
      зарегистрировать в evidence).
      Verify: `pnpm test tests/unit/session-codec.test.ts && pnpm test:property && pnpm test:e2e tests/e2e/session-restore.spec.ts`
- [x] 2.4 D4: window.json persist + `sanitizeWindowBounds` в main-процессе.
      Verify: `pnpm exec playwright test --config playwright.electron.config.ts -g "session"`
- [x] 2.5 D5: renderer-owned zoom (`apps/web/src/settings.ts`, ctrl+wheel/pinch listener, CSS zoom root,
      localStorage settings), preload inbound `tessera:zoom`, меню-роли → click-handlers; fallback
      `setVisualZoomLevelLimits` только если красный замер показал самоприменение Chromium.
      Verify: зум-e2e + `pnpm exec playwright test --config playwright.electron.config.ts -g "session"`
      + побайтовый экспорт-тест.

## 3. Соседние suites против регрессии

- [x] 3.1Keyboard-contract девиация не сдвинулась: `pnpm test tests/unit/editor-keymap.test.ts &&
      pnpm test tests/unit/rich-roundtrip.test.ts`; interior-edit и recommit e2e-гарды зелёные.
- [x] 3.2 Полные наборы: `pnpm test` (единственный разрешённый красный — парсерный оракул), `pnpm test:e2e`,
      `pnpm test:bdd`, `pnpm build:desktop && pnpm package:desktop && pnpm test:desktop` (packaged smoke +
      cross-shell byte-exact обязательно после правок renderer'а).

## 4. Доказательства и документы

- [x] 4.1 Транскрипты §1–§3 (красные, включая перемаркировку диалоговых тестов, и зелёные) в
      `evidence/implementation-run-2026-10-08.md` (критичные — внутри файла, не только %TEMP%).
      Verify: файл содержит команды+выводы каждого замера.
- [x] 4.2 `docs/VERIFICATION-LEDGER.md`: одна Repaired-строка `TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM`
      (discovery: операторский walkthrough 2026-10-08, requirements 4/6; красная база и фикс — по хешам
      коммитов; re-measured числа; явная ссылка на product decision об удалении диалога). Девиации и
      `L5`-строку `docs/COMPATIBILITY-MATRIX.md` не трогать.
      Verify: `pnpm check:specs` OK; diff COMPATIBILITY-MATRIX пуст; строка в ledger.

## 5. Parity-граница, полная проверка, гейты и архив

- [x] 5.1 `pnpm test:parity` — единственное падение UPSTREAM_PARSER_ORACLE_MISSING; test doubles не
      перемаркированы.
- [x] 5.2 `pnpm verify` — цепочка PASS кроме разрешённого оракула.
- [x] 5.3 `pnpm exec openspec validate --all --strict` — 0 errors (INFO о длине — только предсуществующие).
- [x] 5.4 `pnpm exec openspec status --change add-autosave-session-restore-zoom` → 4/4; флип
      `PHASE_STATUS: VERIFICATION` + только SHA-записи в gate-отчётах.
- [x] 5.5 Свежее read-only POST-ревью (tier ≥ REVIEW_MODEL, fresh-read-only) + `pnpm phase:post` PASS.
- [ ] 5.6 Архив + дословная сверка синхронизированных требований (desktop-cli-runtime 1 MODIFIED + 2 ADDED;
      editor-ui 1 MODIFIED + 1 ADDED) + финальный validate.

## Explicitly out of scope (здесь не чинить)

- Синхронизация/remote-API поверхности, многооконность, нативные OS work-area API.
- Undo/redo через перезапуск; восстановление состояния боковых панелей; rich-fidelity (рендер прочитанного,
  markdown-on-paste, таблицы, link-сущность) — другие будущие change'ы.
- Перемаркировка любых compatibility-строк; закрытие UPSTREAM_PARSER_ORACLE_MISSING; `restore-parser-oracle`
  остаётся not-active planning handoff.
- Шифрование/резервное копирование sessionStorage/localStorage профиля.
