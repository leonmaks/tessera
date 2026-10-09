# PRE-ревью, попытка №1 — reviewerVerdict: PRE FAIL (2026-10-09)

Неизменяемый отчёт первой попытки PRE-гейта. Правки в него не вносятся (docs/PHASE-QUALITY-GATES.md:
«A failed review requires repair in the active change and a fresh review»). Артефакты, которым соответствуют
приведённые ниже SHA-256, — это планирующий набор ДО правок по mustFix; после правок плана они становятся
недействительными и пересчитываются в отчёте попытки №2
(`evidence/pre-implementation-gate.json`).

`reviewerContext: fresh-read-only`, отдельный агентный контекст, read-only ограничения (создание/правка файлов,
мутации git, тестовые наборы запрещены и не выполнялись).

## 1) reviewerVerdict

**PRE FAIL**

## 2) gateStatus

**FAIL**

## 3) mustFix

1. **D2/D3 противоречат друг другу в порядке «settle до flush», из-за чего головной сценарий оператора не
   выполняется.** В текущем дереве любой вызов `command()` сначала делает `await flush()`
   (`apps/web/src/main.tsx:128-131`), а `flush()` → `commitAll()` шлёт **`block.content.set`** для каждого
   черновика (`apps/web/src/main.tsx:114-120`); клик по дате календаря идёт через `openJournal` →
   `command({kind:'journal.open'…})` (`main.tsx:157-163`). Очистка же по D3 — это effect-diff по **уже
   сменившейся** открытой странице (`design.md`, D3: «Effect, а не тело `navigate()`…»), то есть
   `finishEditing` для редактируемого блока достигается ПОСЛЕ того, как pre-flush уже сохранил стёртый
   черновик как пустой блок; после этого guard «на дне есть живые блоки» даёт no-op и день переживает уход.
   Раздел «Последовательность операций → Уход со страницы дня» обещает обратное («1. `finishEditing` … затем
   `flush()` остальных черновиков»). Требуется явное решение в design (pre-navigation settle-хук, покрывающий
   все переходы, либо честно зафиксированное ограничение «при уходе без Ctrl+Enter черновик сохраняется и день
   остаётся») И соответствующий пин в §1.6 — до любой production-правки.

2. **Реф «предыдуущей открытой страницы» по формулировке D3 позволит удалить день, на котором пользователь
   никогда не был.** `const page = state.pages.find(p => p.uuid === pageId) ?? state.pages[0]`
   (`apps/web/src/main.tsx:105`) — при заходе без хэча «открытой» является произвольная `pages[0]` (сортировка
   `pages()` по `content`, `packages/outliner/src/index.ts:70`). D3 предписывает ref именно от `page?.uuid`, а
   секция Risks закрывает только «первый проход ref пуст»; переход «fallback-страница → только что открытый
   день» — это уже НЕ первый проход, и при `pages[0]` == пустой journal-день он будет удалён, что прямо
   нарушает операторское ограничение «ONLY when the user leaves them» и формулировку дельты «SHALL be removed …
   at the moment the user leaves it». Нужна прецизация D3/D9 (кандидат на очистку — только реально открытая
   ранее страница, например из явных переходов/восстановленной сессии, а не из fallback-резолва) плюс пин
   «пустой день, который никогда не открывали, не удалён».

3. **Верификационные BDD-команды `--tags=@editor` (tasks 1.1) и `--tags=@outliner` (tasks 1.2/2.6) выбирают
   ноль сценариев — ложно-зелёное доказательство.** Таких тегов в репозитории нет вообще:
   `tests/bdd/features/editor.feature:1` = `@phase-07 @editor-ui`, `tests/bdd/features/outliner.feature:1` =
   `@phase-02` (совпадения `@editor|@outliner` как отдельного тега нет ни в одном `.feature`; совпадения в
   `journal.feature:1`/`rich-block-editor-core.feature:1` — это `@editor-ui`). `cucumber.mjs` не задаёт ни
   `tags`, ни `--fail-empty-test-run`, поэтому прогон отфильтрует всё и сообщит «0 scenarios», а ожидание tasks
   2.6 («все сценарии passed») будет выполнено вакуумно. Должно быть исправлено в tasks.md до §1: либо
   проставить feature/scenario-теги `@editor`/`@outliner` (это внутри `tests/**`), либо переписать Verify-строки
   на фактически существующие селекторы.

4. **Внутренний конфликт двух ADDED-требований одного дельта-файла, который уйдёт в main-spec дословно.**
   `specs/tasks-journals/spec.md`, сценарий «Marking does not touch the graph»: GIVEN «a journal day page for an
   existing date is open and the graph revision is R», WHEN «the user opens another existing journal day …»,
   THEN «the graph revision SHALL remain R» — при открытом дне БЕЗ блоков это неизбежно нарушается вторым
   ADDED-требованием того же файла («A journal day without blocks is removed when the user leaves it»: уход =
   транзакция удаления). Поскольку задача 5.6 сверяет синхронизированные требования побайтово, правку нужно
   внести сейчас (уточнить GIVEN «…and the open day keeps at least one block» либо сузить WHEN до размещения/
   смены месяца), иначе §1 будет написан против противоречивого контракта.

## 4) nonCriticalFindings

1. Якорь `deleteBlocks` в design.md указан как `packages/outliner/src/index.ts:90` — фактически `:86`
   (`async deleteBlocks…`); строка `:90` в файле относится к `createPage`/`insertBlock`.
2. Якорь `mutate` указан как `:148` — фактически `private async mutate` на `:143`.
3. Якорь `editor-client.ts:26-31` (использован и в Context, и в D9) неверен: `execute` занимает
   `packages/graph-client/src/editor-client.ts:22-26`, reload-then-rethrow — `:24-25`; диапазон `:26-31` — это
   метод `query`.
4. Якорь `journalPageForDate (editor-runtime.ts:144-148)` смещён: type-алиас `:147`, объявление `:148`, сам
   `db.scan([':journal/date'])` — `:149`, `find` — `:150`.
5. Якорь `RichBlock (:417-450)` в design.md: компонент `apps/web/src/main.tsx:417-448`; `:449` —
   `type RichDocumentType`, `:450` — `createRoot(...)`.
6. Provenance-сдвиг: `evidence/planning-baseline-2026-10-09.md` закоммичен в handoff-коммите `6001447`, а не в
   планирующем `f526e5f` (см. `git show --stat 6001447`), при этом BASE_COMMIT описан как «planning-set commit».
   В рамках PROCESS_CONTROL_SCOPE, но источник цифры «23/0» фактически снят уже после `f526e5f`.
7. В том же baseline указан `tests/bdd/steps/journal.steps.ts:6` как место прямого драйва `createEditorRuntime`
   — импорт на `:7` (`import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js'`),
   `Given` — `:19-23`.
8. design/tasks подают перестановку пина `.cal-day.is-today` (`tests/e2e/journal.spec.ts:76`) как обязательную;
   по D6 признак `is-today` сохраняется, так что пин НЕ аннулируется новым контрактом. Если он всё же
   переставляется на `is-active`/`aria-current`, обоснование должно быть в evidence, а не выдано за вынужденное.
9. D1 не определяет поведение, когда проекция пустоты падает: `canonicalizeEditorDocument` возвращает
   невалидный ввод нетронутым (`apps/web/src/draft-boundary.ts:37-40`), а `documentToPlainText` контрактует уже
   канонический документ (`packages/domain/src/rich-document.ts:141`; `main.tsx:394-397` уже оборачивает его
   try/catch именно поэтому). Нужен явный RULE «ошибка проекции/парсинга ⇒ НЕ считаем пустым ⇒ не удаляем» и,
   симметрично, правило что schema-отказ `settle` обязан оставаться в видимом канале (main-spec
   `openspec/specs/editor-ui/spec.md:128` «Failed saves remain visible and recoverable» и `:169` «A rejected
   block save is reported with its reason»), иначе D9 превратит реальный отказ сохранения в тихий no-op.
10. Гонка «пустое содержимое сначала сохраняется autosave'ом, потом settle удаляет (revision +2)» и
    обязательная вычистка `pending`/`committed` по удалённому uuid — честная находка Risks; в §3 её нужно
    закрепить пином, а не оставить текстом.
11. Запись `openspec/changes/archive/2026-10-09-add-active-day-marking-and-empty-cleanup/**` привязана к дате;
    при архивации в более поздний день гейт пометит все файлы архива вне scope. Tasks 0.1 это декларируют
    заранее, но это предсказуемое падение гейта — держать как известный риск, не как «repair по ходу».
12. Числа baseline `Tests 3 failed | 361 passed (364)` и изолированный контроль `Tests 16 passed (16)`
    (`tests/unit/phase-quality-gate.test.ts`) ревьюер не перезапускал (запрещено) — приняты как booked и
    подлежат пересъёмке в §3.2.

## 5) preconditions (проверено ревьюером лично)

1. `node scripts/phase-quality-gate.mjs --audit` → `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k;
   test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` и `GATE_STATUS: PASS` (exit 0).
2. `node scripts/phase-quality-gate.mjs --pre` → `GATE_STATUS: FAIL` и ровно одно finding:
   `FAIL openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/pre-implementation-gate.json:
   missing pre review report` (exit 1); отчёт PRE не создан и не предзаполнен (в `evidence/` только baseline).
3. Контрольная запись пригодна для PRE: все 11 обязательных ключей, `PLANNING ∈ STATUSES`, `04 ∈ PHASES`,
   `PHASE_POLICY["04"] = {implementation: DEEPSEEK(3), test: QWEN(2), review: QWEN(2)}`, `modelTier` = 3/2/2;
   раскрытие модели в тексте передачи совпадает с прецедентом предыдущего carrier'а.
4. Операторские уточнения зафиксированы в тексте передачи (пустой лист без детей; только journal-дни; только
   в момент ухода; cleanup на закрытии приложения отсутствует; выбран стандартный carrier-путь).
5. `pnpm exec openspec validate --all --strict` → `Totals: 23 passed, 0 failed (23 items)`;
   `openspec status --change …` → `Progress: 4/4 artifacts complete`.
6. Дельты синхронизируемы CLI 1.13.0 (`specs-apply.js:370` требует отсутствия заголовка в main-spec), количества
   блоков 2/1/1 сходятся с proposal/tasks/control-записью, коллизий и near-miss нет.
7. Анти-префабрикация: `git status --porcelain` пусто; `git diff --name-only f526e5f..HEAD` = только
   `docs/phase-control/CURRENT_PHASE.md` + файлы change; грепы `page.delete|block.content.settle|deletePage`
   вне `openspec/**` — нет; в разметке календаря только `is-today`.
8. Механика soft-delete/undo реальна (`index.ts:86/:95/:143/:145-152/:160-168/:189/:195-197`, undo =
   `write(entry.before)`).
9. D5 поддерживается graph-db (`scan` отдаёт все сущности, `project` проецирует атрибуты, `parsePattern` — выбор
   атрибутов) и guard необходим: `deletePage`/`write` никогда не retract'ят `:journal/date`.
10. «Нет out-of-scope правок» подтверждено типами и хостами: exhaustive-компиляции `EditorCommand` нет, switch
    воркера без `default`, оба `/local/editor`-хоста форвардят непрозрачный payload без whitelist,
    `browser-sqlite.worker.ts` реализует только `page.create`; `packages/editor-ui` менять не нужно
    (Ctrl+Enter уже вызывает `onDraft`+`onCommit`).
11. Якоря в целом живые, за исключением перечисленного в nonCriticalFindings 1–5/7.
12. Имена файлов тест-плана существуют; командные формы cmd.exe корректны против `package.json` — кроме тегов
    из mustFix 3.
13. `PROCESS_CONTROL_SCOPE` представим в семантике `scopeFindings` (точный путь или `/**`-префикс);
    `.tmp/planning-baseline.txt` gitignore'ится (`.gitignore:18`).
14. Из baseline ревьюер перепроверил только дешёвые позиции (validate 23/0, гейт-аудит PASS); BDD- и unit-числа
    не перезапускались.

## 6) reviewedArtifacts (байты планингового набора ДО правок по mustFix)

```json
{
 "openspec/changes/add-active-day-marking-and-empty-cleanup/proposal.md": "f95b1319646bd1f4b158a305945d4bc01787b59cb2754a2ab33437f085f14366",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/design.md": "c746835752e6606f7fb14dad8426311c858bf59306a7c7a72a4d400ce7d196db",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/tasks.md": "0e9bab7bf8cd091d6eb70f6eb1fc396b76c0bd162375db267b42da7230264110",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/.openspec.yaml": "8ba8273010ceb66cd0ab320b2f49de179fac6fd6f648317c2cc129442eea7dc0",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/tasks-journals/spec.md": "6c7196ffee06b32ed14217cc713cde738f43255127dff3f41511948c800f4203",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/editor-ui/spec.md": "8f5c181863c964a7844e76d0e807a99543982e6d0ddf4ae465619daaeaaadf68",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/specs/outliner/spec.md": "d21d663f59e066f4b8913faa8f485d7bff4d0795996d18571d8f1a22834a4f1b",
 "openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/planning-baseline-2026-10-09.md": "32961f729cf782e4a6a22e58cbffb33db3451978bc1c199e9183bf4e3a6b718b",
 "docs/phase-control/CURRENT_PHASE.md": "57a1f1b8223ede1676fe9da7bfbe03b940c943f48fb42078e19bcde14e533d45",
 "docs/PHASE-QUALITY-GATES.md": "c8a262c4fe0f153ccfc80c01e15dc755d1c7a38c843d761599a14d1488222aa2",
 "scripts/phase-quality-gate.mjs": "15df525bed002a275eaf02124bc6958aa39619c9fe596130dc91b651d1cabe6c"
}
```

Размеры прочитанных файлов (байт): 12119 / 25859 / 23337 / 40 / 4110 / 2437 / 1476 / 5636 / 37541 / 8418 /
13661 — все ненулевые.

## 7) reviewMethod

Прочитано: control-запись целиком, `docs/PHASE-QUALITY-GATES.md`, `scripts/phase-quality-gate.mjs`, весь
планирующий набор change, main-specs `tasks-journals`/`editor-ui`/`outliner` (перечисление заголовков + тексты
«Failed saves remain visible…», «Editor sends explicit structural intentions…», «Delete removes a selected
structural subtree atomically», «Undo groups semantic operations»), `apps/web/src/main.tsx`,
`apps/web/src/{autosave.ts,draft-boundary.ts,style.css,browser-sqlite.worker.ts}`,
`packages/domain/src/{editor-protocol.ts,rich-document.ts}`, `packages/graph-worker/src/editor-runtime.ts`,
`packages/outliner/src/index.ts`, `packages/graph-client/src/editor-client.ts`, `packages/graph-db/src/index.ts`,
`packages/editor-ui/src/rich-block-editor.tsx`, `packages/desktop-cli-runtime/src/editor-host.ts`,
`scripts/editor-host.ts`, `tests/e2e/journal.spec.ts`, `tests/property/outliner-invariants.test.ts`,
`tests/bdd/steps/journal.steps.ts`, `cucumber.mjs`, `package.json`, целевые грепы по consumer'ам
`EditorCommand`, `is-today/cal-day`, тегам `.feature`, `/local/editor`, анти-префабрикационные грепы.

Выполнено: `--audit` (PASS), `--pre` (FAIL, ровно одна находка missing pre review report),
`openspec validate --all --strict` (`Totals: 23 passed, 0 failed (23 items)`),
`openspec status --change …` (`Progress: 4/4 artifacts complete`), read-only git, `node -e` для SHA-256.
Сознательно не выполнялись vitest/playwright/cucumber/parity/build/typecheck/`pnpm verify` и любые мутации.

Честность модели (самоаттестация ревьюера): свежий read-only reviewer аттестует только собственный класс —
**Qwen3.8-Flash-Next-262k (tier 2)**, ровно пол ревью этой фазы (`PHASE_POLICY["04"].review = QWEN`, гейт
сравнивает через `>=`). Более сильный класс заявить не может: идентификатор модели изнутри сессии не
экспонируется. Read-only reviewer структурно не может аттестовать подлинную модель реализующей сессии;
control-запись фиксирует `IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k` как раскрытое назначение классов
оператора (single-model precedent), поэтому PRE не является свидетельством соответствия реализующей модели.

## Реакция на отчёт (фиксируется здесь, отчёт не правится)

Все четыре mustFix устранены в планирующих артефактах: D2 получил режимы `flush('keep'|'leave')` с обязанным
settle-до-перехода для `navigate`/`openJournal`/`hashchange`; D3 — ref `openedPageUuid` вместо `page?.uuid` с
исключением fallback `state.pages[0]` и новый сценарий «A day that was never opened is not a removal
candidate»; tasks 1.1/1.2/2.6 — явные сценарные теги `@editor`/`@outliner` плюс требование ненулевого
`scenarios` в transcript; дельта `tasks-journals` — GIVEN/WHEN сцены «Marking does not touch the graph»
сужены до дней, сохраняющих живой блок, плюс разграничивающая фраза в тексте требования. Из non-critical
учтены: исправлены якоря (п. 1–5, 7), добавлен provenance-абзац про `6001447` (п. 6), пин `.cal-day.is-today`
объявлен сохраняемым (п. 8), правила «сбой проекции ⇒ не пусто» и «schema-отказ виден» записаны в D9 и в
дельту `editor-ui` с новыми сценариями и unit-кейсом 1.3(i) (п. 9), гонка autosave вынесена в задачу 3.1a
(п. 10), датированный архивный путь остаётся декларируемым риском (п. 11), базовые числа переснимаются в
§3.2 (п. 12).
