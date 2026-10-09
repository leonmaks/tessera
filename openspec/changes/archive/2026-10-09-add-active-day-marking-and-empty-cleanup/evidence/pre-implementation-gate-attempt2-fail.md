# PRE-ревью, попытка №2 — reviewerVerdict: PRE FAIL (2026-10-09)

Неизменяемый отчёт второй попытки PRE-гейта (по планирующему набору коммита `7f8635e`). Правки в него не
вносятся. Единственная блокирующая находка устранена правкой `design.md` (D2, «Последовательность операций»,
Risks), `tasks.md` (1.1, 1.6, 2.4) и дельт; отчёт попытки №3 — `evidence/pre-implementation-gate.json`.

`reviewerContext: fresh-read-only`, отдельный агентный контекст, read-only ограничения (запись файлов, мутации
git и тестовые наборы запрещены и не выполнялись).

## 1) reviewerVerdict

**PRE FAIL**

## 2) gateStatus

**FAIL**

(одна блокирующая находка; все остальные проверки — машинный гейт, OpenSpec, анти-префабрикация, сверка
якорей — пройдены)

## 3) adjudication — четыре пункта попытки №1

### Пункт 1 (порядок settle/flush) — PARTIALLY FIXED (остался один узкий дефект → mustFix №1)

Закрыто: `design.md:88-100` вводит режимы `keep`/`leave` и называет порядок частью контракта; перечислены все
точки смены страницы (`navigate()`, `openJournal()` — `apps/web/src/main.tsx:157-163`, `hashchange` — `onHash`
`main.tsx:173`, регистрация `:181`, эффект `:171-185`, который действительно минует `command()`);
периодический autosave остаётся байт-идентичным (`autosaveTask.current` — `main.tsx:317`, Ctrl+S — `:353`,
close-handler `await flush()` — `:325` вызывают `flush` без аргумента ⇒ режим по умолчанию `keep`); документ
редактируемого блока на момент флэша доступен (он в `pending.current`, который обходит `commitAll`,
`main.tsx:114-120`); необходимый e2e-пин предписан (`tasks.md:127-129`).

Не закрыто: механизм был описан как черновик-управляемый («в режиме `leave` **черновик** редактируемого блока
уходит … через `block.content.settle`», `design.md:94-95`; `tasks.md:171-172`), тогда как `commitAll` после
успешной записи удаляет черновик из `pending` (`main.tsx:117`), а трейлинг-планировщик срабатывает через
700 мс (`main.tsx:85`, `apps/web/src/autosave.ts:39-52`). При паузе ≥700 мс после стирания текста `pending`
пуст, settle не отправляется никогда, пустой лист остаётся живым, guard «живые блоки остались» даёт no-op
(`design.ts:113-114`) и день переживает уход — то есть гарантия `design.md:128-130` при буквальном чтении
механизмов ложна. Нормативно случай покрыт только фразой D8, а предписанный пин тайминг не фиксирует.

### Пункт 2 (идентичность кандидата на очистку) — FIXED

`design.md:116-124` (ref `openedPageUuid`, fallback `pages[0]` его не заполняет), `tasks.md:174-177`
(реализация), `tasks.md:131-132` (пин), сценарий «A day that was never opened is not a removal candidate».
Путь восстановления сессии проверен: `applySession()` ставит `pageId` только из `filterSession`-значения
(`main.tsx:208-232`), `filterSession` обнуляет `pageId` для неживых страниц (`apps/web/src/session.ts:90-95`),
поэтому «перезапуск не восстанавливает несуществующую страницу» реализуемо и закреплено `tasks.md:135-136`.
Восстановленная страница считается открытой — согласовано с D3; формулировка «in this session» заслонила бы
этот случай → nonCritical №5.

### Пункт 3 (BDD-селекторы) — FIXED

Фактические теги подтверждены: `editor.feature:1` = `@phase-07 @editor-ui`, `outliner.feature:1` =
`@phase-02`, `journal.feature:1` = `@phase-07 @editor-ui @tasks-journals @journal`; отдельных `@editor`/
`@outliner` нет (grep по `tests/bdd` даёт только `@editor-ui` и `After({tags:'@journal'})` в
`journal.steps.ts:111`). Утверждение про `cucumber.mjs` подтверждено чтением файла (весь файл — `{paths,
import, format:["progress","summary"]}`, ни `tags`, ни `failEmptyTestRun`), то есть прогон с несуществующим
тегом даёт `0 scenarios` и exit 0. `tasks.md:88-95` создаёт теги внутри `tests/**`, сохраняет существующие и
требует ненулевой `scenarios`; `tasks.md:182-184` (2.6) повторяет требование.

### Пункт 4 (самосогласованность дельты) — FIXED

«Marking does not touch the graph» больше не конфликтует (GIVEN/WHEN с «keeps at least one live block» +
разграничивающая фраза в тексте требования). 6 сценариев requirement'а об удалении взаимно согласованы и
согласованы с `design.md` (no-op без транзакции ↔ `design.md:113-114`; ошибка guard'а ↔ `:110-112`; undo ↔
`packages/outliner/src/index.ts:142`). Согласовано с дельтой `editor-ui` (включая новые сценарии про autosave
внутри открытой правки, не-projectable контент и malformed settle) и с main-спеками: «Failed saves remain
visible and recoverable» (`openspec/specs/editor-ui/spec.md:128`) не нарушается, «Undo groups semantic
operations» (`openspec/specs/outliner/spec.md:54`) и «Delete removes a selected structural subtree
atomically» (`:62`) новых требований не отменяют.

## 4) mustFix

1. **Determinировать окончание правки как обязанность, не зависящую от наличия черновика в `pending`, и
   закрепить этот тайминг пином (правка только планирующих артефактов).**
   - Контракт уже нужен: `design.md:85-86`, D8 (`design.md:171-174`), сценарии «Emptied day disappears on
     leave» (tasks-journals) и «Leaving the block by activating another one also settles it» (editor-ui).
   - Но описанный механизм его не даёт: `design.md:94-95` и `tasks.md:171-172` формулируют leave-режим как
     маршрутизацию **черновика** редактируемого блока, а `commitAll` удаляет запись из `pending` после успеха
     (`apps/web/src/main.tsx:117`), планировщик же коммитит трейлером через 700 мс (`main.tsx:85`,
     `apps/web/src/autosave.ts:39-52`). Буквальная реализация: пользователь стёр текст, подождал ≥700 мс
     (статус «Все изменения сохранены»), кликнул другую дату/активировал другой блок → ни одного
     `block.content.settle`, пустой лист жив, guard дня даёт no-op (`design.md:113-114`) → головное требование
     оператора молча не выполняется, а предписанные тесты (`tasks.md:127-129`) этого не увидят, так как идут
     быстрый путь (<700 мс).
   - Требуется: (а) в D2/D3 и tasks 2.4 записать, что завершение правки отправляет `block.content.settle` для
     отслеженного редактируемого блока **всегда**, независимо от того, остался ли черновик в `pending`, с
     явным указанием источника итогового документа (`pending` → иначе последний подтверждённый документ того же
     uuid); (б) в tasks 1.6 добавить детерминированный пин «ввёл → стёр → дождаться состояния «Все изменения
     сохранены» (автосейв прошёл) → уйти кликом по другой дате календаря БЕЗ Ctrl+Enter → блок удалён и пустой
     день удалён», а также вариант «… → активировать другой блок → лист усажен»; (в) зафиксировать в evidence
     ожидаемый revision +2 как легальный исход (уже декларировано в Risks и 3.1a).

## 5) nonCriticalFindings

1. Устаревший якорь `design.md:21`: «сортировка `pages()` по содержимому, `packages/outliner/src/index.ts:70`»
   — `pages()` на `:74` (`:70` — `this.visible = visible;`).
2. Устаревший якорь `design.md:97`: слушатель `hashchange` указан как `main.tsx:167-178`; фактически `onHash` —
   `main.tsx:173`, регистрация `:181`, mount-effect `:171-185`.
3. Смещения на одну строку: `apps/web/src/draft-boundary.ts:37-40` (функция — `:36-39`, файл заканчивается на
   `:39`); `main.tsx:394-397` как место вызова `documentToPlainText` в `try/catch` (комментарий `:394-397`,
   сам `projectPlain` — `:398`).
4. `proposal.md:29`: «у `OutlinerService` (`packages/outliner/src/index.ts:36-58`)`» — интерфейс заканчивается
   раньше `:58` (`:58` — `interface HistoryEntry`); `deleteBlocks` действительно `:36`.
5. Формулировка нового сценария «A day that was never opened is not a removal candidate» («never opened **in
   this session**») расходится с лексикой D3, где восстановление сессии = «открыта». Надо либо переформулировать
   («…which the user has not opened, including a page restored into the session»), либо добавить отдельный
   закрепляющий сценарий restore→уход; текущее решение дизайна (restore = кандидат) корректно и операторскому
   ограничению не противоречит.
6. Main-spec `openspec/specs/tasks-journals/spec.md:26-33` «Journal lookup is idempotent … SHALL return the same
   UUID regardless of display format or repeated requests» сформулирована безусловно и после синка будет стоять
   рядом с «Reopening a removed day creates a fresh page». Формального конфликта в тестах нет (ни один пин не
   пересекает удаление), но в evidence надо записать carve-out «идентичность гарантируется, пока страница
   жива»; переписывать existing-requirement без MODIFIED-дельты нельзя.
7. Сценарий «Marking does not touch the graph» не оговаривает, что оба дня имеют канонический ISO-заголовок:
   открытие legacy-дня порождает транзакцию ленивого ремонта
   (`packages/graph-worker/src/editor-runtime.ts:126-130`), и THEN «revision SHALL remain R» станет ложным.
   Тесты обязаны строить дни через `journal.open`; зафиксировать допущение в evidence.
8. Датированный архивный путь `openspec/changes/archive/2026-10-09-add-active-day-marking-and-empty-cleanup/**`
   (`CURRENT_PHASE.md:400`): при архивации позже 2026-10-09 гейт пометит все файлы архива вне scope
   (`scopeFindings` сопоставляет только точный путь или `/**`-префикс). Известный предсказуемый риск.
9. Прокинанент букинга: SHA-256-список внутри `evidence/pre-implementation-gate-attempt1-fail.md` — байты ДО
   правок; текущие хэши `design.md`/`tasks.md`/обеих дельт/planning-baseline отличаются, `proposal.md`,
   `.openspec.yaml`, дельта `outliner`, `CURRENT_PHASE.md`, `PHASE-QUALITY-GATES.md`, `phase-quality-gate.mjs`
   совпали с attempt-1 — признак того, что отчёт не правился. Сам файл отчёта обязан остаться неизменным
   навсегда.
10. Размещение BDD-сценариев settle: `tests/bdd/steps/editor.steps.ts` сейчас двигает `createEditorController`
    из `packages/editor-ui` (и спавнит Playwright), а не `createEditorRuntime`; задача 1.1 кладёт командные
    сценарии settle именно туда, не сказав, что там нужна новая runtime-секция с собственным teardown (по
    образцу `After({tags:'@journal'})`, `journal.steps.ts:111`). В пределах `tests/**`, реализуемо, но
    дублирует unit 1.3; правильнее — `journal.feature`/отдельная фича.
11. Числа планировой базы (`Tests 3 failed | 361 passed (364)`, изолированный контроль `16 passed (16)`)
    ревьюер не перезапускал (запрещено) — приняты как booked и подлежат пересъёмке в §3.2.

## 6) preconditions (проверено ревьюером лично)

1. `node scripts/phase-quality-gate.mjs --audit` → `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k;
   test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` / `GATE_STATUS: PASS`, exit 0.
2. `node scripts/phase-quality-gate.mjs --pre` → `GATE_STATUS: FAIL` + ровно одна находка
   `…/evidence/pre-implementation-gate.json: missing pre review report`, exit 1; отчёт PRE не предзаполнен
   (в `evidence/` только `planning-baseline-2026-10-09.md` (6825 B) и `pre-implementation-gate-attempt1-fail.md`
   (21554 B)).
3. Контрольная запись пригодна для PRE at PLANNING (`ACTIVE_CHANGE` :256, `ACTIVE_PHASE: 04` :263,
   `PHASE_STATUS: PLANNING` :348, `BASE_COMMIT` :352, модели :353-357, гейты `REQUIRED` :358-359,
   `NEXT_PHASE_ALLOWED: false` :362, `ARCHIVE_ALLOWED: false` :364; 11 обязательных ключей скрипта :9-21,
   `PLANNING ∈ STATUSES` :22, `04 ∈ PHASES` :23, `PHASE_POLICY["04"] = {DEEPSEEK, QWEN, QWEN}` :36 →
   `modelTier` 3/2/2 :79-85, сравнение `>=` :187-192).
4. Обе scope-секции покрывают нужное (`IMPLEMENTATION_SCOPE` :388-393, `PROCESS_CONTROL_SCOPE` :395-403,
   семантика `scopeFindings` :205-211).
5. `openspec validate --all --strict` → `Totals: 23 passed, 0 failed (23 items)`; валидация change — valid;
   `status` → `Progress: 4/4 artifacts complete`.
6. Дельты синхронизируемы CLI `@fission-ai/openspec` 1.13.0 (`specs-apply.js:370`); ADDED-заголовки отсутствуют
   в main-спеках; счётчики 2/1/1 (10+8+4 сценария) совпадают с заявлением.
7. Анти-префабрикация: `git status --porcelain` пусто; HEAD `7f8635e65505687fc07a376fd036b4b516df1fc4`;
   `git diff --name-only f526e5f..HEAD` = только control-запись + 6 файлов change; грепы
   `block.content.settle|page.delete|deletePage|aria-current|is-active` — 51 совпадение, все в `docs/` и
   `openspec/`, ноль в `apps/`, `packages/`, `tests/`.
8. Механика soft-delete/undo реальна (`deleteBlock` :95, `deleteBlocks` :86, `mutate` :143, `write` :144-152,
   `undo` :142 = `write(entry.before)`); `operationId` переопределяется адаптером
   (`editor-runtime.ts:14-18`).
9. `db.scan` (`packages/graph-db/src/index.ts:73-78`) возвращает все сущности с проекцией атрибутов → фильтр D5
   необходим и реализуем; уникального индекса по значениям атрибутов нет (`:12-13`), поэтому повторное открытие
   дня может создать новую страницу.
10. Единое правило пустоты достижимо (`parseRichDocument` бросает на невалидном — `rich-document.ts:116-120`;
    `documentToPlainText` — `:141-160`; `projectPlain` в рендерере — `main.tsx:398`;
    `canonicalizeEditorDocument` — `draft-boundary.ts:36-39`); `updateBlockDocument` (`outliner/index.ts:92`)
    считает `content` тем же `documentToPlainText`.
11. Две новые ветки схемы аддитивны: единственная выборка по `command.kind` — switch `editor-runtime.ts:77-139`
    без exhaustiveness; оба `/local/editor`-хоста форвардят непрозрачный payload
    (`packages/desktop-cli-runtime/src/editor-host.ts:43,143`; `apps/desktop/src/main.ts:89-96`);
    `apps/web/src/browser-sqlite.worker.ts` — без switch по командам редактора. Правки `packages/editor-ui`,
    `packages/graph-client`, `apps/desktop`, `desktop-cli-runtime` не требуются (Ctrl+Enter уже отдаёт документ
    в `onCommit`, `main.tsx:446`).
12. Тест-план по харнессам соответствует реальности (BDD-джорнал — runtime `:7,19-23`; триггеры рендерера —
    Playwright; инварианты — property; отсутствие cleanup на закрытии — desktop-пин
    `tests/desktop/close-autosave.spec.ts` `:83`, `:112`); 22 упомянутых пути существуют.
13. Командные формы cmd.exe корректны против `package.json` (:19-35); shim существует; `.tmp` gitignore'ится.
14. Операторские решения зафиксированы (`CURRENT_PHASE.md:243-253`, proposal §Product decisions).

## 7) reviewedArtifacts (байты на HEAD `7f8635e`)

```json
{
 "openspec/changes/add-active-day-marking-and-empty-cleanup/proposal.md": "f95b1319646bd1f4b158a305945d4bc01787b59cb2754a2ab33437f085f14366",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/design.md": "b8f9182dc78e79e067707e124421a105c526d65afd863b1e351a118a17816673",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/tasks.md": "10c08b30a2d8f04487bd10aeb015e252081e279b5b147a3ded26813209522551",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/.openspec.yaml": "8ba8273010ceb66cd0ab320b2f49de179fac6fd6f648317c2cc129442eea7dc0",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/tasks-journals/spec.md": "59d11c6b86d51e6a93031fc8d6bcf8b5a6bb3fda1a57a237256a8b6d6bd9e664",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/editor-ui/spec.md": "45e0fd63bf997a3b135af9d66a7f273ebcedff14fd754dc6c8e2985f20d2b8e4",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/outliner/spec.md": "d21d663f59e066f4b8913faa8f485d7bff4d0795996d18571d8f1a22834a4f1b",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/planning-baseline-2026-10-09.md": "ab27bafbd0af361417e3f84dafaa2285d60dd333433270f9c693344c4ed9b7bd",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/pre-implementation-gate-attempt1-fail.md": "f7f765c4da3f87ad4f55ad1f18e93e374b00cd2f31e84eb162450807b446e961",
 "docs/phase-control/CURRENT_PHASE.md": "57a1f1b8223ede1676fe9da7bfbe03b940c943f48fb42078e19bcde14e533d45",
 "docs/PHASE-QUALITY-GATES.md": "c8a262c4fe0f153ccfc80c01e15dc755d1c7a38c843d761599a14d1488222aa2",
 "scripts/phase-quality-gate.mjs": "15df525bed002a275eaf02124bc6958aa39619c9fe596130dc91b651d1cabe6c"
}
```

Размеры (байт): 12119 / 33807 / 28402 / 40 / 4961 / 3824 / 1476 / 6825 / 21554 / 37541 / 8418 / 13661.

## 8) reviewMethod

Прочитано: control-запись (421 стр.), `docs/PHASE-QUALITY-GATES.md` (§5, модельная политика, правила повторного
ревью :39/:61/:104/:105/:119), `scripts/phase-quality-gate.mjs` (:1-240), весь планирующий набор change,
main-спеки `tasks-journals`/`editor-ui` (:59-138, :211-234)/`outliner` (:53-87), `apps/web/src/main.tsx`
(451 стр. поточечно), `apps/web/src/{autosave.ts,draft-boundary.ts,session.ts,browser-sqlite.worker.ts,style.css}`,
`packages/domain/src/{editor-protocol.ts,rich-document.ts}`, `packages/graph-worker/src/editor-runtime.ts`,
`packages/outliner/src/index.ts`, `packages/graph-client/src/editor-client.ts`, `packages/graph-db/src/index.ts`,
`packages/desktop-cli-runtime/src/editor-host.ts`, `apps/desktop/src/main.ts`, `tests/e2e/journal.spec.ts`,
`tests/e2e/autosave.spec.ts`, `tests/bdd/steps/journal.steps.ts`, `tests/bdd/steps/editor.steps.ts`,
`tests/property/outliner-invariants.test.ts`, `tests/desktop/close-autosave.spec.ts`, `cucumber.mjs`,
`package.json`, `.gitignore`, целевые грепы и автоматический экстракт всех `file:line`-якорей с построчной
сверкой.

Выполнено: `--audit` (PASS), `--pre` (FAIL, одна находка), `openspec validate --all --strict` (23/0),
валидация change (valid), `openspec status` (4/4), read-only git (`rev-parse HEAD` = `7f8635e6550568…`),
`node -e` для SHA-256 и извлечения строк. Сознательно не выполнялись тестовые наборы, сборки, typecheck,
`pnpm verify`, `--post` и любые мутации.

Честная самоаттестация модели: reviewer аттестует только собственный класс и только в пределах подтверждаемого
изнутри сессии — честный нижний уровень **Qwen3.8-Flash-Next-262k-класс (tier 2)**, ровно пол ревью этой фазы
(`PHASE_POLICY["04"].review = QWEN`, гейт сравнивает тиеры через `>=`, `scripts/phase-quality-gate.mjs:187-192`).
Более сильный класс не заявляется: идентификатор модели хардваром не экспонируется, и заявить «выше пола» было бы
неверифицированным утверждением. Read-only reviewer структурно не может аттестовать подлинную модель
реализующей сессии; control-запись указывает `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k`
(`CURRENT_PHASE.md:353`) как раскрытое операторское назначение классов по single-model прецеденту, и данный PRE
не является подтверждением соответствия реализующей модели этому классу.

## Реакция на отчёт (фиксируется здесь, отчёт не правится)

mustFix №1 закрыт: D2 получил отдельное требование «завершение правки не зависит от наличия черновика» с
источником итогового документа (`pending` → иначе `committed` того же `uuid`, якоря `main.tsx:67/:74/:118/:152`)
и обязательным обходом коалесинга для пустого листа; «Последовательность операций» и Risks переписаны под этот
пункт; tasks 2.4 формулирует `finishEditing(blockId)` с тем же источником документа; tasks 1.6 содержит
детерминированный тайминг-пин (после завершения фонового автосохранения, уход кликом по дате без `Ctrl+Enter`,
плюс вариант через активацию другого блока) с явным указанием, что быстрый путь этот регресс не ловит;
легальность `revision +2` закреплена в Risks и tasks 3.1a. Из non-critical учтены: якоря (п. 1–4, исправлены в
design/proposal), лексика сценария про неopenную страницу (п. 5 — переформулирован без «in this session»,
восстановленная страница явно исключена из «никогда не открывали»), допущение канонических заголовков для
сцены «Marking does not touch the graph» (п. 7 — добавлено в GIVEN), размещение BDD-сценариев settle (п. 10 —
перенесено в новый runtime-управляемый `block-settle.feature` вместо `editor.feature`). Пункты 6 (carve-out
идемпотентности journal-lookup), 8 (датированный архивный путь) и 11 (пересъёмка базовых чисел в §3.2)
оставлены как декларируемые в evidence.

Уточнение к п. 6 (сверка якоря при переносе в tasks): требование «Journal lookup is idempotent» находится в
`openspec/specs/tasks-journals/spec.md:42-48` (в тексте отчёта выше указан диапазон `:26-33`); в tasks 4.1
зафиксирован проверенный диапазон `:42-48`.

Уточнение к пункту 2 adjudication (тот же класс): обнуление `pageId` для неживой страницы в `filterSession` —
`apps/web/src/session.ts:84` (в тексте отчёта указан диапазон `:90-95`, где на самом деле фильтруются
`drafts`). Проверенный якорь нигде в планирующих артефактах не цитируется, на план это не влияет.
