# Implementation run evidence — add-autosave-session-restore-zoom (2026-10-08)

Хроника замеров carrier'а: планинг-якоря, красная базовая линия, зелёные прогоны, соседние suites.
Критичные транскрипты сохраняются внутри файла (не только в volatile %TEMP%) — правило carriers после
POST-ревью fix-rich-save-boundary-and-layout.

## Планинг-якоря и пре-брейк (замерены при планировании, HEAD 0b28a6f; перепроверено PRE-ревью #1)

- Close flow: `apps/desktop/src/main.ts` `requestClose()` показывает save/cancel/discard `showMessageBox`
  (диалог :40). Микродрифт номеров в замороженном proposal/design (PRE-ревью #1, nonCritical #1):
  фактически `requestClose` :32-48 (не 35-49), `replySchema` :18 (не 17), `new BrowserWindow` :78 (не 83),
  zoom-роли меню :92 (не 96); точны :40 и `packages/desktop-cli-runtime/src/desktop-policy.ts:7-11`.
  Файлы планинга не правились ради номеров (байт-идентичность объекта ревью); корректура здесь.
- Зелёная база electron close: после `pnpm build:desktop`
  `pnpm exec playwright test --config playwright.electron.config.ts -g "close"` → `3 passed (18.2s)`
  (tests/desktop/client.spec.ts :70, :100, :149) — измерено PRE-ревью #1.
- Единственный localStorage-ключ во всём apps/**: `tessera.collapsed`; `zoomFactor`/`setVisualZoomLevelLimits`/
  window.json/settings/session storage отсутствуют; baseline upstream PINNED `be800f17`.

## Гейт-замеры handoff-фазы

- `node scripts/phase-quality-gate.mjs --audit` → `GATE_STATUS: PASS`,
  `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k`.
- `node scripts/phase-quality-gate.mjs --pre` до букинга отчёта → `GATE_STATUS: FAIL` c ровно одной находкой
  `FAIL openspec/changes/add-autosave-session-restore-zoom/evidence/pre-implementation-gate.json: missing pre
  review report` (fail-closed доказан в PRE-ревью #1 и повторно после amend-коммита 1e62ace).
- `pnpm exec openspec validate --all --strict` → `Totals: 23 passed, 0 failed (23 items)` (до и после amend);
  `openspec status --change add-autosave-session-restore-zoom` → 4/4.

## PRE-ревью #1 (свежий read-only, честная tier-2 самоаттестация): вердикт PRE FAIL

- mustFix 1 — мейн editor-ui спецификация («A rejected block save is reported with its reason»,
  openspec/specs/editor-ui/spec.md ~:156-167) содержала «The save/cancel/discard close choice remains
  available unchanged» и шаг «and chooses to save»; после sync она противоречила бы dialog-free close.
  Закрыт коммитом 1e62ace: дельта содержит `## MODIFIED Requirements` этого требования с сохранением
  заголовка единственного сценария «Rejected commit is not a silent refusal to close»; счётчики
  (proposal Impact, tasks 5.6, комментарий control-рекорда) приведены к desktop-cli-runtime 1 MODIFIED +
  2 ADDED; editor-ui 1 MODIFIED + 1 ADDED.
- mustFix 2 — tasks §1.6 не перечислял всех потребителей удаляемого `closeDecision`: закрыто тем же
  коммитом, перечислены tests/unit/desktop-lifecycle.test.ts:13-18, Scenario Outline «Closing cannot
  silently lose a draft» (electron-desktop.feature) и electron-desktop.steps.ts:34 (spawn `-g close:`),
  с диспозициями и инвариантом префикса заголовков `close:`.
- Folded nonCritical: клавиатурный зум Ctrl++/Ctrl+-/Ctrl+0 добавлен в красный 1.4; quota round-trip на
  pagehide — в 2.3. NonCritical #4 (follow-on CONTROL-carrier про implementation-tier) зарегистрирован
  для будущего операторского handoff — вне scope этого carrier'а.

## §0 PRE букинг и флип (после PRE-ревью #2)

- PRE-ревью #2 (свежая read-only сессия, честная tier-2 самоаттестация Qwen-class): вердикт **PRE PASS**,
  mustFix пусто; закрытие обоих mustFix attempt #1 подтверждено diffs (`git show 1e62ace`), cross-check
  гипотетического sync (вне двух модифицируемых мейн-требований носителей снятого close-контракта не
  осталось), green close-база перемерена freshly: `3 passed (16.6s)`.
- Отчёт забронирован: `evidence/pre-implementation-gate.json` (reviewedArtifacts — пересчитанные node crypto
  отпечатки amended-набора 1e62ace + CURRENT_PHASE.md/tasks.md по правилу буккинга).
- Порядок гейта (измерено): `pnpm phase:pre` требует `PHASE_STATUS=PLANNING` — первый прогон после
  преждевременного флика дал `FAIL docs/phase-control/CURRENT_PHASE.md: PRE gate requires
  PHASE_STATUS=PLANNING`; статус возвращён к PLANNING, повторный прогон:
  `pnpm phase:pre` → `GATE_STATUS: PASS`; `pnpm check:phase-gate` → `GATE_STATUS: PASS` (и до, и после
  финального флика).
- Флип `PHASE_STATUS: IMPLEMENTATION` выполнен после PASS; в отчёте обновлены исключительно SHA-записи
  CURRENT_PHASE.md (`b78f5fd4…`) и tasks.md (`b5a6ff1d…`, чекбоксы 0.1/0.2) — выводы/прекондишены не тронуты.

## §1 Красная базовая линия

### §1.1–§1.3 (unit/property/BDD) — красные транскрипты (исполнены на дереве после 82e62be)

- `pnpm test tests/unit/session-codec.test.ts` → exit 1:
  `Error: Cannot find module '../../apps/web/src/session.js' … Test Files 1 failed (1)` — красное по
  отсутствию модуля, ассерты не тронуты.
- `pnpm test tests/unit/settings-zoom.test.ts` → exit 1: `Cannot find module '../../apps/web/src/settings.js'`.
- `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts` → exit 1, `Tests 8 failed | 1 passed (9)`:
  `AssertionError: expected 'undefined' to be 'function' // typeof closeAfterFlush` и
  `TypeError: sanitizeWindowBounds is not a function`. Прошедший 9-й —Regression-guard «существующие
  экспорты остаются», зелёный заранее, честно.
- `pnpm test:property` → exit 1, `Test Files 1 failed | 15 passed (16)` — падает только новый файл,
  `Cannot find module '../../apps/web/src/session.js'`; чужие property-файлы зелёные.
- Tег BDD
  `node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@desktop-cli-runtime`
  → exit 1: `ERR_MODULE_NOT_FOUND ... apps\web\src\autosave.js imported from tests/bdd/steps/desktop-cli-runtime.steps.ts`
  — красный по загрузке steps-модуля тега (все 12 сценариев тега не исполняются до D1–D5; честная
  причина зарегистрирована комментарием в самом блоке шагов).
- Соседние guard-тесты после добавления фичи: `pnpm test tests/unit/bdd-config.test.ts
  tests/unit/desktop-cli-runtime.test.ts tests/unit/desktop-lifecycle.test.ts` → 6 passed (Gherkin-парсинг
  валиден, lifecycle-файл не затронут). Регистрация всех 14 новых шагов проверена скриптом
  (`checked 14 steps, unregistered 0`) — красный не по причине undefined-step.
- **Коррекция ошибочного пина до любой реализации (не ослабление ради зелёного):** в
  tests/unit/settings-zoom.test.ts «honours explicit bounds» красная правка содержала
  `clampZoom(0.3, 0.2, 0.4) === 0.4`, что противоречит семантике клампа (значение ВНУТРИ границ
  сохраняется) и property-инварианту clamp. Заменено на пару `0.3→0.3` (внутри — сохраняется) и
  `0.5→0.4` (выше — к потолку). Реализации модулей на момент правки не существовало; пин
  региструется здесь и будет виден POST-ревьюеру в диффе.
- Закреплённые контрактные пины красного набора (обязательны для зелёной реализации):
  decodeSession принимает УЖЕ РАЗОБРАННОе значение (JSON-текст → null); focus.offset ≥0 finite;
  decodeSettings — вне диапазона clamp-in (9→2, 0.1→0.5, 1.37→1.4), не-finite → null;
  sanitizeWindowBounds — без округления (float → undefined), |v|≤100000 включительно,
  размеры 700×500 включительно; closeAfterFlush — `typeof==='function' && length===1`, true→true,
  false→false; autosave scheduler — один trailing-таймер на период покоя, setTimer/clearTimer инъекцией.

### §1.4/§1.5 (e2e/electron) — красные транскрипты (все прогнаны на дереве после 82e62be; прогоны с
### временным флагом --retries=0 без изменения конфигов: фейлы детерминированные)

- `pnpm test:e2e tests/e2e/autosave.spec.ts` → 2/2 RED:
  `autosave: paused typing commits the draft without any user action (17.1s)` —
  `Expected: "Все изменения сохранены" Received: "Сохранение…" Timeout: 15000ms` (черновик в
  pending, статуса saved нет); `autosave: manual save after autosave coalesces into one revision`
  — та же причина. Замерено: dirty-текст статуса сегодня «Сохранение…».
- `pnpm test:e2e tests/e2e/session-restore.spec.ts` → 3/3 RED; предусловия прошли ДО красной
  проверки («Выбрано: 1», редактор смонтирован, `.block-row.max` прикреплён, `window.scrollY > 0`,
  маркер черновика виден): `tessera.session.v1 must be written / Received: null` — ключа нет вообще.
- `pnpm test:e2e tests/e2e/stale-session.spec.ts` → RED: до красной строки прошли alert=0, статус
  saved и полный цикл создания страницы; падение
  `stale uuids must be filtered out of the rewritten payload` (в payload все 5 фейковых uuid).
- `pnpm test:e2e tests/e2e/zoom.spec.ts` → 2/2 RED: `ctrl+wheel must change the CSS zoom … Expected:
  >= 0.05 Received: 0`; клавиатура `Expected: 1.2 Received: 1`. Попутный замер для D5: Chromium сам
  НЕ применяет ctrl+wheel в CSS-зум (`fallback setVisualZoomLevelLimits` измерением НЕ требуется).
- `pnpm exec playwright test --config playwright.electron.config.ts tests/desktop/close-autosave.spec.ts -g "close:"`
  → `close: dirty draft flushes and the app exits with no dialog consulted` FAIL с прямым
  доказательством `dialog consultations: 1` (текущий save/cancel/discard);
  `close: acknowledged content never asks anything` — легитимный зелёный guard (для чистого
  состояния диалога нет и сегодня). Заголовок сохраняет префикс `close:` (инвариант 1.6c).
  Измерено: в inject-скоупе main-процесса Electron НЕТ `require` (REQUIRE_PROBE
  `require is not defined`), поэтому счётчик диалогов читается из живого main-процесса — маркерный
  файл оставлен безвредным no-op guard'ом.
- `pnpm exec playwright test --config playwright.electron.config.ts tests/desktop/session-zoom.spec.ts -g "session"`
  → `session: window bounds persist through window.json and relaunch` FAIL
  (`window.json must be written on resize/move debounce — Received: false`);
  `zoom: ctrl+wheel level survives relaunch and export bytes match` FAIL на зуме, причём экспорт-
  конвейер подтверждён зелёным ДО красной строки (file A побайтово `# Desktop\n\n- Zoom parity\n`);
  `session: corrupt window.json falls back to defaults without dialogs` — честно
  green-by-absence (файл никто не читает; оставлен guard'ом для sanitizeWindowBounds: мусор ⇒
  1280×850, alert 0). Примечание: `-g "session"` захватывает и `zoom:`-тест этого файла (grep
  матчит заголовок с путём) — проверено эмпирически.
- Отклонения красного набора от первичного брифа (все зарегистрированы): направление ctrl+wheel не
  пинится (D5 фиксирует шаг/кламп/persist, не вектор) — пин |Δ|≥0.05 + границы + persist; знак
  заминен ровно на клавиатуре (Ctrl+=,+0.2 / Ctrl+-,+0.1 / Ctrl+0,1.0); autosave-тест 2 —
  форвард-контракт (сегодня commitRich безусловно шлёт команду; коалесценция ручной дорожки —
  требование D1, фейл сегодня всё равно «автосейв не наступил»); ⛶-локатор заскоплен на
  `.rich-toolbar` (role-запрос падал strict-mode violation — дефект локатора, не продукта);
  scroll-тест опирается красным на `stored.scrollY > 0`, т.к. Chromium сам восстанавливает скролл
  при reload.
- Все тесты electron/e2e создавались БЕЗ product-заглушек: красный = «состояние есть, но не
  персистится / диалог спрашивается / зум не двигается», а не «контрола нет».

## §2 Зелёные прогоны D1–D5

Production-правки (все в IMPLEMENTATION_SCOPE): `packages/desktop-cli-runtime/src/desktop-policy.ts`
(`closeAfterFlush`, `sanitizeWindowBounds`+`WindowBounds`; `closeDecision` удалён), новые
`apps/web/src/{autosave,session,settings}.ts`, интеграция в `apps/web/src/main.tsx` (autosave-планировщик
700 мс через существующую очередь `actions`, reject-only unload-guard, session mirror/persist/restore,
ctrl+wheel/клавиатурный зум, RichBlock читает draft, коалесценция повторного ручного сохранения),
`apps/desktop/src/main.ts` (dialog-free `requestClose` → `inspectDrafts('save')` → `closeAfterFlush`,
`window.json` чтение с санитайзером + debounce-запись 500 мс + синхронная запись перед выходом, меню
«Вид» roles→click-handlers c IPC `tessera:zoom`), `apps/desktop/src/preload.ts` (экспозиция `onZoom`,
входящий `tessera:zoom` с allow-list delta ∈ {−1,0,1}), `apps/web/src/desktop.d.ts` (тип `onZoom?`).

### §2.1 Defect-found во время зелёной фазы (закрыты в scope, без ослабления тестов)

1. **Ре-маунт редактора на первом нажатии (пинг-понг ключа).** Первый зелёный прогон
   `pnpm test:e2e tests/e2e/autosave.spec.ts` упал с `Received string: "utosaved textA"` —
   добавление `(draft===undefined?'':':draft')` в `key` RichBlockEditor ре-монтировало TipTap на
   первом же onDraft; свежий Editor фокусируется в начало документа, и остаток набора вставлялся
   ПЕРЕД первыми символами. Для восстановленного из сессии черновика суффикс не нужен (редактор
   монтируется заново с `initial=draft`). Суффикс удалён — тесты не правились. Повтор: зелёный.
2. **Залипание session-mirror на React bail-out.** `pnpm test:e2e tests/e2e/session-restore.spec.ts`
   (2 fail + 1 flaky): персист писал `drafts:[{...,"text":"Dr"}]`, `scrollY:0` при живом полном
   черновике. Замер ручным харнесом (временный скрипт, удалён): onDraft вызван 17/17 раз, но
   `sessionMirror.current` присваивался только в render, а между подряд идущими клавишами
   `dirtyCount` не меняется → React пропускает render → зеркало устаревает; scroll-listener же
   жил в mount-closure `[]`-эффекта и читал stale `page`. Ремонт: `syncSessionMirror()` вызывается
   явно перед каждой записью (`persistSession`, pagehide-persist) и в `draft()`; mount-listeners
   переведены на свежие refs `sessionKick`/`sessionFlushNow` (тот же паттерн, что `autosaveTask`);
   убран bootstrap-доврайт пустого payload в `applySession` (он обгонял poll-предусловие red-спеков).
3. **Registered deviation (не product):** предусловие-чтение `stale-session.spec.ts`
   («poisoned payload in place») конфликтовало с законным быстрым restore+rewrite приложения —
   недетерминированный test-hook, а не дефект: init-script гарантированно исполняется до app-кода,
   контрактный фильтр проверяется финальным poll'ом. Предусловие убрано (регистрация в комментарии
   спеки); покрытие контракта не уменьшено. `FAKE_*` id и финальная проверка «ни одного мёртвого
   uuid» сохранены дословно.
4. **Транзитный worker-teardown:** первый прогон `session-zoom.spec.ts` дал `3 passed` +
   `Worker teardown timeout of 60000ms exceeded` (exit 1); `tasklist` — ноль висящих electron.exe;
   немедленный повтор: `3 passed (30.8s)`, exit 0. Наблюдение зарегистрировано, конфигурация/тесты
   не тронуты; при повторении в §3 — ремонт отдельным решением.

### §2.2 Зелёные транскрипты (host-forms, все исполнены после финальных правок)

```text
$ pnpm typecheck
> tsc -p tsconfig.json --noEmit            # exit 0

$ pnpm test tests/unit/session-codec.test.ts tests/unit/settings-zoom.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts tests/unit/desktop-lifecycle.test.ts
 ✓ tests/unit/desktop-lifecycle.test.ts (3 tests)
 ✓ tests/unit/desktop-policy-close-bounds-zoom.test.ts (9 tests)
 ✓ tests/unit/session-codec.test.ts (16 tests)
 ✓ tests/unit/settings-zoom.test.ts (16 tests)
 Test Files  4 passed (4)   Tests  44 passed (44)

$ pnpm test tests/property/session-zoom-invariants.test.ts
 ✓ tests/property/session-zoom-invariants.test.ts (6 tests)
 Test Files  1 passed (1)   Tests  6 passed (6)

$ node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@desktop-cli-runtime
 11 scenarios (11 passed) / 37 steps (37 passed)

$ pnpm build:desktop                        # vite build OK (dist/desktop, дважды: до и после §2.1)
$ pnpm test:desktop tests/desktop/close-autosave.spec.ts
 ok 1 close: dirty draft flushes and the app exits with no dialog consulted (4.5s)
 ok 2 close: acknowledged content never asks anything (4.6s)      # 2 passed — повтор после пересборки
$ pnpm test:desktop tests/desktop/session-zoom.spec.ts
 ok 1 session: window bounds persist through window.json and relaunch (4.8s)
 ok 2 session: corrupt window.json falls back to defaults without dialogs (2.0s)
 ok 3 zoom: ctrl+wheel level survives relaunch and export bytes match (5.7s)   # 3 passed, повтор чистый
$ pnpm test:desktop tests/desktop/client.spec.ts
 10 passed (46.4s)   # включая переписанные close:-контракты 1.6c и соседние SQLite/isolation/export/ownership/packaged

$ pnpm test:e2e tests/e2e/autosave.spec.ts        # 2 passed (12.9s) — контрольный после §2.1(2)
$ pnpm test:e2e tests/e2e/session-restore.spec.ts # 3 passed (27.2s)
$ pnpm test:e2e tests/e2e/stale-session.spec.ts   # 1 passed (7.4s) — после registered deviation
$ pnpm test:e2e tests/e2e/zoom.spec.ts            # 2 passed (9.8s)

$ node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags=@electron-desktop
 14 scenarios (14 passed) / 55 steps (55 passed)   # 2m27.9s — новый Outline «Closing follows the flush
                                                  # outcome alone» + spawn-acceptance 'close:' по инварианту
```

Precondition-риск из планинга («Сохранение…» против 700 мс debounce в electron close-autosave) не
реализовался: оба прогона стабильны без изменения delayMs.

## §3 Соседние suites

### §3.1 Defect-found: editor-native heading vocabulary ломал save-границу (закрыт в scope)

Симптом в соседних suites (`working-editor.spec.ts`, `rich-save-boundary.spec.ts`) выглядел как
флейк msedge: блок после активации иногда содержал заголовок без набора текста, статус «Не сохранено»,
последующие команды (в т.ч. «Добавить блок») молча не исполнялись, локаторы таймаутили.

Криминалистика (исполняемые замеры, не догадки):
- Снап графа в момент фейла: первый канонический блок страницы остаётся `paragraph`, а новый блок
  приходит как `{"type":"heading","attrs":{"level":2},…}` — редактор самопроизвольно был в
  heading-state.
- Живой отвергаемый draft payload, захваченный на границе:
  `[heading attrs{level:2} 'Parent', paragraph]`; ответ графа — zod `strictObject`:
  `Invalid rich block document: content.0 … Unrecognized key: "level"`. Канон домена кодирует уровень
  через `attrs.style.fontSize` (domain `depthToLevel`: ≥28→H1, ≥24→H2, ≥20→H3;
  `packages/domain/src/rich-document.ts:373-379`), `attrs.level` запрещён схемой.
- Стек materialization (`Element.prototype.insertBefore` wrap): вызов идёт из TipTap
  `createChain().run()` → `view.dispatch`, т.е. из приложения, не из тестового ввода.
- Единственный продюсер `attrs.level` в приложении — toolbar-цепочки H1/H2 (`toggleHeading({level})`
  в `apps/web/src/main.tsx`). Зонд голых `richBlockExtensions` (create+focus, без команд) даёт
  канонический doc.
- Механика каскада: `command()` ожидает `flush()`, а autosave повторно отвергает зависший
  неканонический draft ⇒ каждая последующая команда падает до `execute` (deadlock очереди).
  Семантика reject сохранена сознательно (её пишит контракт fix-rich-save-boundary); устранён
  источник отвергаемого shape, а не валидность.

Ремонт (все файлы в IMPLEMENTATION_SCOPE): новый `apps/web/src/draft-boundary.ts` —
`canonicalizeEditorDocument` переписывает `heading.attrs.level` → `attrs.style.fontSize` на
draft/commit/restore-границах (`draft()`, `commitRich()`, read-side `applySession` в `main.tsx`);
существующий явный числовой `style.fontSize` приоритетнее уровня; не-doc/мусор транзитится нетронутым,
так что строгость графовой валидации не изменилась. Прецедент D1 (отключать у источника то, что нельзя
канонически представить) расширяется контрактом: editor-native vocab нормализуется на границе draft.
Тесты: `tests/unit/web-draft-boundary.test.ts` (5 tests: таблица headingFontSize, живой payload →
parseable с fontSize 24, level отбрасывается при явном размере, вложенность columns, транзит мусора);
e2e-pin `save-boundary: heading toolbar edits persist through the boundary` (H2 кнопка → текст →
коммит без alert → персист → в хранимом JSON нет `"level"` → reload readonly).

Честная регистрация: спонтанный переход живого редактора в heading-state под msedge **не локализован**
(Heisenbug: с тяжёлой инструментацией — prototype-wrap/CDP-throttle/sampling profiler — флейк не
воспроизводился 0/5, 0/6, 0/8, 0/22; без неё наблюдался 2/5). Класс неканонических heading-draft'ов
обезврежен полностью (любой продюсер level-now), а остаточная деградация осталась loud:
`afterEach`-гард `__tesseraEditorDegraded === 0` в `working-editor.spec.ts`.

Мышиный репро на исправленном дереве (тот же харнес, что воспроизводил deadlock), ×8 подряд —
все строки зелёные:
```text
ok after-commit degraded= 0 status= Все изменения сохранены   # ×8
```

### §3.2 Incident (предыдущее окно, исправлен в scope): never-loaded окно блокировало quit

pw:browser лента проблемного teardown-прогона:
```text
<launching> … [pid=18132] <launched>
[pid=18132][err] … ERR_FAILED (-2) loading 'tessera://app/index.html'   # окно создано, страница не загрузилась
[pid=18132] <gracefully close start>   # requestClose дожидается IPC persist 20с — не отвечает
Worker teardown timeout of 60000ms exceeded.
[pid=18132] <kill>
taskkill stdout: SUCCESS: the process with PID 18132 has been terminated.
```
Причина: `requestClose` для никогда не загруженного окна ждал renderer-IPC вечно, модалка выхода
блокировала quit. Ремонт в `apps/desktop/src/main.ts`: шорткат `webContents.getURL() === ''`
(persist bounds → host.close → destroy → quit) и `quitting`-гард в bootstrap-catch. Контроль ×2 exit 0
(до heading-ремонта) + полный набор §3.3 ниже (после).

### §3.3 Контрольные транскрипты (все после финальных правок дерева; HEAD 72ab26e + рабочие правки)

```text
$ pnpm typecheck                                        # exit 0

$ pnpm test                                              # единственная красная — разрешённый оракул
 Test Files  1 failed | 99 passed (100)
 Tests  1 failed | 347 passed (348)
 FAIL tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
 upstream provider                                        # UPSTREAM_PARSER_ORACLE_MISSING (docs/COMPATIBILITY-MATRIX)

$ pnpm test tests/unit/editor-keymap.test.ts tests/unit/rich-roundtrip.test.ts
 Test Files  2 passed (2)   Tests  15 passed (15)         # 3.1: keyboard-contract девиация не сдвинулась

$ pnpm test:e2e tests/e2e/rich-save-boundary.spec.ts     # 4 passed (включая новый heading-pin)
$ pnpm test:e2e tests/e2e/working-editor.spec.ts         # 6 passed (прежние два фейла зелёные)

$ pnpm test:e2e                                          # прогон #1, exit 0
 32 passed (3.0m) | 1 flaky | 1 skipped
$ pnpm test:e2e                                          # прогон #2 (контроль), exit 0
 32 passed | 1 flaky | 1 skipped
# единственный flaky в обоих: journal.spec.ts «Today opens an editable canonical page»
# (attempt1 toHaveCount, retry зелёный) — предсуществующий, задокументирован в
# docs/VERIFICATION-LEDGER.md (строки TESSERA-INTERIOR-EDIT-LINEBREAK / TESSERA-RICH-SAVE-BOUNDARY:
# "pre-existing … auto-retried to green"). Изолированный контроль:
$ pnpm test:e2e tests/e2e/journal.spec.ts                # 5 passed

$ node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs
 113 scenarios (113 passed)
 404 steps (404 passed)                                   # полный набор, совпадает с эталоном

$ pnpm build:desktop && pnpm package:desktop             # vite build OK; electron v44.4.0 → dist\releases\Tessera-win32-x64
$ pnpm test:desktop                                      # финальное дерево (renderer-правки включены в бандл 707.71 kB)
 16 passed (1.3m)                                        # exit 0; packaged smoke + cross-shell byte-exact включительно
```

Единственный красный во всём §3 — парсерный оракул (`UPSTREAM_PARSER_ORACLE_MISSING`), разрешённый
контрактом COMPATIBILITY-MATRIX; никаких ослаблений тестов не выполнялось.

## §4 Ledger

Одна Repaired-строка `TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM` добавлена в `docs/VERIFICATION-LEDGER.md`
(коммит `e55efca`): discovery — операторский walkthrough 2026-10-08, requirements 4/6; хеш-ссылки
красной базы `069ff4f`, production `72ab26e`, фиксов §3 `ca545b2`/`a617fcf`; re-measured числа §3.3;
явная ссылка на product decision об удалении диалога (proposal §Product decision). Девиации и
`L5`-строка `docs/COMPATIBILITY-MATRIX.md` не тронуты: `git diff --stat HEAD -- docs/COMPATIBILITY-MATRIX.md`
пуст; `pnpm check:specs` → `Specs: OK (21 capabilities)`; `pnpm check:boundaries` →
`Architecture boundaries: OK`.

## §5 Гейты

```text
$ pnpm test:parity
 Test Files  1 failed | 16 passed (17)
      Tests  1 failed | 35 passed (36)
 FAIL  tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned upstream provider
 AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING" instead of resolving
# ровно разрешённое падение; test doubles не перемаркировались

$ pnpm exec openspec validate --all --strict
 Totals: 23 passed, 0 failed (23 items)                   # INFO-пометки о длине — предсуществующие

$ pnpm exec openspec status --change add-autosave-session-restore-zoom
 Progress: 4/4 artifacts complete
```

Incident гейт-прогона #1 (untracked scope): первый `pnpm verify` упал на `check:phase-gate`
находками `resume.txt / tmp-parity.txt / tmp-verify.txt: changed outside approved implementation/process
scope` — скрипт засчитывает все untracked-файлы (`git ls-files --others`). Собственные tmp-транскрипты
удалены после переноса содержимого в этот файл; оператор явно указал удалить `resume.txt` (чужой
untracked-файл не удалялся без его команды). После этого дерево `git status --porcelain` пустое.

Incident гейт-прогона #2 (деградация среды): второй прогон дошёл до unit-шага, где
`tests/unit/phase-quality-gate.test.ts > passes the locked handoff audit` упал с
`Command failed: git … commit -q -m fixture baseline` (initGitRepo, stdio ignore), а изолированный
повтор завис. Форензика: минимальный ручной repro (init/add/commit в %TEMP%) — 786 мс, ок; git/node
сирот нет; диск 20 ГБ свободен; в `%TEMP%` накопилось **1732** мусорных fixture-каталогов
`tessera-*` (1648 старше часа) от дневных прогонов — тот же класс среды, что описан комментарием
самого теста («antivirus/search-indexer pass», FIXTURE_TIMEOUT=60 с). По явномy решению оператора
зачищено `tessera-*` старше 1 часа: `candidates 1630 removed 1630 failed 0`; контрольный
`pnpm test tests/unit/phase-quality-gate.test.ts` → **16 passed (88.7s)**, тест в пределах бюджета.
Ослаблений теста/гейта не было.

```text
$ pnpm verify                    # чистое дерево, после зачистки среды — exit 1 ровно на разрешённом оракуле
Architecture boundaries: OK
Specs: OK (21 capabilities)
GATE_STATUS: PASS                # check:phase-gate --audit
> tsc -p tsconfig.json --noEmit  # exit 0
 Test Files  1 failed | 99 passed (100)
 Tests  1 failed | 347 passed (348)
 FAIL tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
 upstream provider               # UPSTREAM_PARSER_ORACLE_MISSING — единственный красный цепочки
```

Цепочка PASS на всех шагах кроме разрешённого оракула (exit 1 цепочки вызывает ровно он) — формулировка
tasks 5.2 выполждена; совпадает с практикой предыдущих carrier'ов (Phase 09 release-gate table).

Свежее read-only POST-ревью (5.5): независимая general-purpose сессия, строгий read-only, честная
tier-2 самоаттестация — вердикт **POST PASS**, mustFix [], 7 nonCritical (зарегистрированы в отчёте).
Ревьюер лично: git-audits всех 10 коммитов 09332e5..HEAD (все in-scope), пересчёт fingerprint'ов
(совпали; замороженный набор байт-идентичен PRE-объекту, tasks.md — только чекбоксы), `--audit` PASS,
`--post` до букинга FAIL ровно «missing post review report» (fail-closed), validate 23/0, status 4/4,
`pnpm test tests/unit/web-draft-boundary.test.ts` 5 passed. Отчёт забронирован
`evidence/post-implementation-gate.json` (коммит `2ad99ee`), после чего:

```text
$ pnpm phase:post
GATE_STATUS: PASS                  # exit 0 — машинный POST гейт зелёный
```

Контроль на финальном дереве (после букинга транскриптов и флипа 5.5): `pnpm phase:post` → PASS и
`pnpm check:phase-gate` → PASS (MODEL_RECOMMENDATION без MODEL_SWITCH_REQUIRED).

## §5.6 Архив и дословная сверка

```text
$ pnpm exec openspec archive add-autosave-session-restore-zoom --yes
 Task status: 22/23 tasks            # последний незакрытый — сама задача 5.6
 Applying changes to openspec/specs/desktop-cli-runtime/spec.md:  + 2 added  ~ 1 modified
 Applying changes to openspec/specs/editor-ui/spec.md:            + 1 added  ~ 1 modified
 Specs updated successfully.
 Change 'add-autosave-session-restore-zoom' archived as '2026-10-08-add-autosave-session-restore-zoom'.
```

Дословная побайтовая сверка 5 синхронизированных блоков требований (архивная дельта ↔ мейн-спек,
node-crypto сверка текстовых блоков): «Desktop failures and closing preserve user control»,
«Desktop restores the full session», «Desktop zoom follows input and persists»,
«A rejected block save is reported with its reason», «Editor persists edits promptly without user
confirmation» — все VERBATIM (checked 5, bad 0). Финальный `pnpm exec openspec validate --all --strict`
→ 22 passed / 0 failed (INFO-пометки о длине предсуществующие). CONTROL-флипы: ledger-строка
`TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM` закрыта в той же форензике; CURRENT_PHASE возвращается к
HANDOFF_REQUIRED с ожидаемым терминальным FAIL (`active OpenSpec change does not exist`), как
задокументировано правилом конца roadmap; COMPATIBILITY-MATRIX не тронут — новый parity-evidence
отсутствует по дизайну.
