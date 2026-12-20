# Design

## Context

Мотивация и решения пользователя — в proposal.md. План активирован явным поручением пользователя после отдельного handoff, независимого PRE и actual phase:pre (evidence/handoff-review.json, evidence/pre-implementation-gate.json, evidence/phase-pre.txt). Stage1 закрыт в `archive/2026-11-13-add-rich-block-tables-stage-1`; активный change выполняется в IMPLEMENTATION до всех exit checks и независимого POST. Upstream pin неизменен. Запрошенные настройки личные, сортировка меняет сохранённый документ.

Наблюдаемая база, проверенная по source/tests:

| Текущий путь | Наблюдение и следствие |
|---|---|
| packages/domain/src/rich-table-content.ts | createRichTable, limits и read-only editing status; база pure guards, не новый grid engine |
| packages/domain/src/rich-document.ts | table attrs сохраняются, у rows/columns нет durable IDs; не добавлять идентификаторы или schema migration ради личных настроек |
| packages/editor-ui/src/rich-table-extension.ts | whole-row moves, tableEditMeta, closeHistory, exact paragraph exits, action reasons; сортировка должна использовать те же history boundaries |
| packages/editor-ui/src/rich-table-controls.tsx | beforeAction, bookmark и stale/current-doc guards; есть контур безопасного действия после typing |
| packages/editor-ui/src/rich-table-selection.ts | logical table/row/column/path addressing по полной native модели; DOM-порядок не является identity |
| packages/editor-ui/src/rich-table-clipboard.ts; article-paste.ts | физические прямоугольники и validate-before-dispatch; скрытые дырки требуют нового guard |
| apps/web/src/main.tsx | revision-aware drafts, predecessor checkpoints и semantic save/settle; не создавать параллельную queue |
| apps/web/src/rich-readonly-view.tsx; rich-readonly-caret.ts | renderer строит native table и logical-cell addresses; личный вид нужен в reader и editor одинаково |
| apps/web/src/section-disclosure-preferences.ts | уже есть локальный preference storage с fingerprint и safe fallback; переиспользовать архитектурный образец, не менять section preferences |
| apps/web/src/style.css | table-local horizontal overflow, fixed layout, row isolation; вертикальный sticky viewport ещё не реализован |
| tests/e2e/rich-block-tables.spec.ts; unit/contract/property/parity/desktop counterparts | действующий stage1 corpus, реальные saves/Undo/limits/legacy и benchmark 100×20; все должны остаться регрессиями |

## Goals / Non-Goals

**Goals:** единый canonical document, личная проекция без скрытого удаления; сохранённая стабильная сортировка; обратимый, объяснимый и доступный UI при 100×50; согласованность page/journal/event и browser/desktop.

**Non-Goals:** horizontal sort, multisort, auto-resort при каждом вводе, live collaborative preferences, новые RPC/graph properties/row UUIDs, SQL/Datalog filtering API, formulas, virtual grid, merges, DnD, новые section contexts. Ограничения stage1 по новым данным сохраняются. Табличная фильтрация — локальная проекция документа, не замена публичного Datalog query contract.

## Decisions

### D1. Граница authority и хранения

Зависимости: `apps -> graph-client -> domain services -> graph-worker -> adapters`. Новый domain helper только вычисляет ключи/перестановку/вид из immutable input. UI-owned view state содержит условия, индексы и pin flags, но не другую изменяемую копию graph document. Сохранённая сортировка передаёт полный canonical document через существующий semantic block.content.set/settle. Raw graph writes, UI-authoritative commits, новые RPC и imports из private package src запрещены.

Альтернативы: сортировать только DOM отвергнуто явным выбором пользователя; сохранять фильтры в graph отвергнуто его вторым решением. Публичные row IDs требуют отдельного codec/compatibility scope и не нужны для bounded personal view.

### D2. Сортировка и сравнение

Только один ключ и явный тип. Все data rows участвуют, включая скрытые; configured top header не участвует. Left-header cells являются частью строки. Результат — permutation исходных целых row subtrees, без пересоздания их rich content; ширины колонок и остальные root nodes неизменны. Ноль/одна data row или identity permutation — no-op, без predecessor flush. Объяснение около кнопки: «Сортируются все строки, включая скрытые». Нет автоматического повторного применения сортировки после ввода; badge показывает последнюю команду, а не обещает поддерживаемый инвариант порядка.

Ключи строятся из семантического содержимого поддержанного подмножества: text runs подряд, hardBreak и граница абзаца/list item — `\n`; marks и list markers не участвуют. NFC, outer trim; пустой ключ всегда последний. Text: `Intl.Collator('ru-RU', {usage:'sort', sensitivity:'base', numeric:false})`; equal-key stability сохраняется и для descending (не reverse всего массива). Golden fixtures включают кириллицу/ё, латиницу, регистр, дубликаты и числа как текст. Runtime/ICU provenance фиксируется в evidence; peers принимают сохранённый порядок, не пересортировывают его самостоятельно.

Numeric: complete signed decimal with dot, без separators/exponent/currency; сравнение нормализованных sign/integer/fraction strings без потери precision при больших целых. Date: строгий Gregorian YYYY-MM-DD, leap-year validation и сравнение компонентов, без timezone/Date.parse heuristics. Пустота не ошибка; любой непустой invalid sort key отвергает операцию целиком с logical row/column address. Invalid typed cells для фильтра — nonmatch, invalid operand — ошибка применяемой формы. Не угадывать тип по большинству значений.

Последовательность эффективной сортировки:
1. Проверить supported shape, key/type и current collapsed table target; selection ranges не являются сортируемым подмножеством.
2. Вычислить permutation из актуального draft, получить bookmark, revision и точный document baseline; проверить no-op.
3. Существующий beforeAction сохраняет pending typing. При отказе/закрытии pass/смене draft сортировку не применять, оставить ввод и reason.
4. Повторно проверить baseline и выполнить один closeHistory/tableEditMeta transaction с полной permutation; caret следует исходной строке по permutation. Remap личных скрытых row indices выполняется по той же permutation.
5. Существующая queue сохраняет действие с одним operationId и одной publication. На stale/reject полный draft сохранён, foreign graph не меняется, automatic rebase нет.
6. Local Undo возвращает только действие; saved Undo проходит прежним shared semantic route. Для известного собственного Undo remap inverse permutation; при неоднозначном внешнем Undo безопасный reset view. Два pending Undo/late ack покрываются регрессией stage1.

### D3. Личный вид и отсутствие устойчивых координат

Preference v1: `{version, graphUuid, blockUuid, tablePath, canonicalTableSHA256, filters, hiddenRows, hiddenColumns, pinTop, pinLeft}`. Не сохранять тексты, canonical document или undo snapshots в preference storage. Runtime validation: version, bounded 10 conditions, 1000-char operands, integer indices в фактических dimensions; boolean pins, допустимые modes/operators, unique hidden indices, защищённые шапки и >=1 visible column. Namespace `tessera.rich-table-view.v1`; графы изолированы. Адрес `tablePath` логический, не DOM-index. В этом этапе разрешены stage1 root tables.

Restore только при exact address + SHA-256 canonical table baseline. При reload/restart различие раскрывает полную таблицу и объявляет сброс. Digest — adapter effect (например WebCrypto), domain не импортирует browser globals. Пока hash не готов, полный вид; async result применяется только к тому же immutable document generation. FNV из section disclosure не копировать как достаточную collision protection. Storage failure сохраняет in-memory controls с необязательным сохранением после reload и nonblocking status.

При известных локальных операциях state plugin получает явные row/column maps: sort/move переставляют индексы; insert создаёт незакрытые координаты; delete удаляет настройки исчезнувших элементов и predicates удалённого столбца с сообщением. Local content-only typing сохраняет coordinates; persisted baseline обновляется после acknowledgement. Pending draft preference не записывать поверх accepted baseline. Unknown/foreign document replacement не сопоставлять по тексту/duplicate fingerprints: affected view reset. Изменение соседнего текста вне table не сбрасывает baseline, если tablePath сохранился. При внешней смене root path view не угадывается. Это осознанная плата за отсутствие graph IDs; полноценная cross-device identity — другой change.

### D4. Фильтры, скрытие, focus и редактирование

Форма применяет изменения кнопкой «Применить», Escape отменяет только незавершённую форму. До 10 AND predicates, без OR/executable expressions. Видимые rows = header + matching data rows минус manual hidden; counts показывают matching/total/manual-hidden отдельно. «Очистить фильтры» оставляет manual hiding/pins; «Показать всё» убирает filters+hiding, оставляет pins; «Сбросить вид» убирает всё. Controls вне table scroll/hidden rows, доступны при нулевом результате. Нельзя скрыть semantic header band или последнюю видимую колонку. Все data rows скрыть можно: пустое состояние без synthetic graph row.

В editor сохраняются все PM nodes/positions; hiding — renderer decorations/DOM presentation, не replace document. В reader используются те же pure visibility indices. Caret mapping по logical addresses полной таблицы; DOM positions не становятся key. Активная редактируемая строка временно keep-visible, если вводу перестал соответствовать фильтр; badge сообщает исключение. Пересчёт её видимости — после ухода из строки, IME/composition не прерывается. При explicit hide активной строки/колонки focus переводится к table view control без закрытия pass/дополнительного commit. View change отменяет незавершённый resize preview, а не сохраняет его.

Tab/ShiftTab/стрелки пропускают hidden nodes; modifiers/composition сохраняют ownership. После native navigation, включая modifier keys, selection guard переводит любой скрытый logical target к ближайшей видимой ячейке либо к внешнему paragraph/control без изменения документа. При omitted coordinates Tab в последней видимой ячейке выводит в следующий paragraph, не создаёт табличную строку, которая сразу исчезнет. Отсутствующий следующий paragraph создаётся отдельным undoable boundary intention по stage1; view toggle само по себе его не создаёт. По этой причине delta содержит полный MODIFIED keyboard requirement с прежними RBT09–12 и новым RTS233; stage1 при полном виде сохраняется.

Rectangular range с невидимыми физическими промежутками: copy/cut/clear/paste reject до dispatch, причина «Сначала покажите скрытые данные». Прямоугольник полностью видимых соседних физических cells продолжает stage1. Single visible-cell edit и resize разрешены; resize обновляет полный canonical column, включая невидимые rows. Row/column CRUD/move, whole-table delete и header toggles при omitted data недоступны до Show all. Сортировка — явно заявленное исключение, затрагивающее все rows. Отсутствие видимых строк не превращает документ в пустой для settlement.

### D5. Закрепление

Только existing top/left semantic bands, отдельно и вместе; отсутствие band даёт disabled reason. Pin — view-only, не header toggle. При активном pin общий table-local viewport имеет max-height `min(480 CSS px, доступная высота main pane минус controls)`; при pin off сохраняется stage1 layout. Если доступная высота не позволяет controls + header + одну data row, sticky временно выключается с доступным статусом, таблица остаётся достижима. При нулевом результате фильтра достаточно header + empty-state/recovery controls, без synthetic data row. Это responsive fallback, не исчезновение данных.

Один semantic table DOM без editable clones; sticky th, opaque background и corner stacking. Offset слева вычисляется по реально отображаемой первой header-column ширине; скрытые колонки не создают пустых зазоров. Учитывать resize, zoom и локальные scroll positions. Не менять stage1 `scope`, `colgroup` semantics, no horizontal main-pane overflow. Перед реализацией конкретный CSS/NodeView prototype проверить на сохранение row-isolation performance; запрещено ослаблять budgets вместо исправления.

### D6. Copy/export

Полный table copy/export всегда из canonical draft/accepted document и включает скрытое. Подпись «Полная таблица, включая скрытые данные». Explicit «Копировать видимую таблицу» строит временный rectangular fragment из visible indices и вызывает существующий safe HTML/TSV serializer без graph command. Visible corner/header roles пересчитываются только в fragment; protected header bands остаются видимыми. Не изменять исходные attrs/widths/marks, не сериализовать local preference fields. Zero visible data rows — visible copy disabled с причиной, full copy доступен. Обычный range-copy через hidden gap остаётся reject; это другое действие. Opaque/loss reports и clipboard limits прежние. Legacy page plain export профиль не расширяется; это проверяется существующим parity.

## CX priorities and estimates

CX index здесь — прогноз полезности, не измеренная удовлетворённость или доказанная частота. Формула: `100 × (0.35C + 0.30F + 0.20B + 0.15E) / 5`, где C — критичность, F — ожидаемая частота, B — охват пользователей, E — снижение усилий, оценки 0–5. Профиль: заметки, рабочие списки и сравнительные матрицы. Пилот не является разрешением убирать обязательный scope.

| Фича | C/F/B/E | CX | Приоритет | Человеко-дни с целевыми тестами |
|---|---|---:|---|---:|
| Безопасность скрытых данных, stale, Undo | 5/5/5/5 | 100 | P0 | 6–10 |
| Show all, reset и понятные причины | 5/4/5/5 | 94 | P0 | 2–3 |
| Стабильная сортировка строк | 4/4/5/4 | 84 | P1 | 5–8 |
| Фильтры строк | 4/4/4/5 | 83 | P1 | 6–9 |
| Скрытие/показ столбцов | 3/4/4/4 | 73 | P1 | 3–5 |
| Закрепление сверху | 3/4/5/4 | 77 | P1 | 3–5 |
| Ручное скрытие строк | 3/2/3/3 | 54 | P2 | 2–3 |
| Закрепление слева и matrix corner | 3/2/3/4 | 57 | P2 | 3–5 |
| Handoff/PRE, общий regression/performance/Electron/parity/POST | — | обязательный exit | P0 | 8–12 |
| **Итого** | | | | **38–60** |

Диапазон — труд команды, не календарный срок/стоимость агента. Двойной счёт avoided: строки фич включают focused BDD/TDD, последняя строка — общий handoff и интеграционные exits. До первого runtime prototype погрешность ±40–50%. Порядок: foundation/P0 → sort → filters → column visibility/top pin → row visibility/left pin → общая приёмка. Все slices — один change без автоматического запуска следующей roadmap phase.

Пилот: не менее 5 пользователей, задания «отсортировать и отменить», «найти строки», «скрыть и вернуть», «прочитать широкую матрицу». Цели: >=90% завершённых заданий без подсказки, 0 потерь/неожиданных скрытых изменений, median <=3 содержательных действия после выбора столбца для sort/hide и <=5 для одного filter. Время/ошибки/обратная связь записываются с method/sample size. Если пилот недоступен, CX остаётся прогнозом, метрики не объявляются измеренными; usability script и исследовательский pilot — отдельное согласованное мероприятие, executable UI acceptance обязателен.

## BDD and test strategy

RTS201–233 определены в delta specs; blueprint в bdd/rich-block-tables-stage-2.feature. Там же traceability.md связывает каждый ID с будущим тестом. Blueprint пока не в tests/bdd и не является executed evidence. Тесты появляются только после handoff/PRE: BDD bindings → smallest RED → minimal production → focused GREEN → properties → actual graph parity → full verification. Каждый исправленный дефект получает постоянный fixture/seed; старые tests не заменяются.

Properties: stable permutation/content multiset; fixed header; comparator antisymmetry/transitivity/stable ties/empty-last; exact large decimals/valid Gregorian dates; filter AND/visibility/Show all idempotence; inverse local maps; immutable inputs; no command/history for view actions; no hidden data mutation/copy leaks; adapter round-trip. Seeds 20261120–20261123 и regression seeds после RCA не менять ради PASS. Fixtures: duplicate-key rich matrix, mixed typed invalid keys, all-hidden/zero-result, duplicate tables/graph IDs, legacy spans/ragged/opaque, stale/late ack, storage failures, malicious preference input.

Performance fixture и input stage1 сохраняются: 100×20, 20 words/cell, 10%lists, 20 warmup +100 native-keydown samples. Mount<=1500ms, input p95<=100ms, 20×10 paste<=1000ms. Новые budgets: 20 warmup +100 измерений apply/clear filter и show/hide на том же fixture, event-to-next-painted-view p95<=150ms; sort click-to-local-painted-order<=300ms на 100×50, 10 односимвольных words/cell, 10%lists, 20warmup/100measurements, save acknowledgement отдельно; pinned scroll 100 кадров после20warmup, inter-frame p95<=50ms и <=2 CSS px header drift. Размеры/word mix/measurement method и raw samples фиксируются до production. Никаких silent retries и увеличения budgets при FAIL; browser-bearing checks последовательно без concurrent Vite/build jobs.

## Planned file scope and dependencies

Перед PRE точный handoff allow-list ниже сверяется с frozen dirty inventory; это предлагаемый scope, не изменение current control.

Existing production: packages/domain/src/index.ts; packages/editor-ui/src/{index.ts,rich-block-editor.tsx,rich-table-extension.ts,rich-table-controls.tsx,rich-table-clipboard.ts,rich-table-selection.ts}; apps/web/src/{main.tsx,rich-readonly-view.tsx,rich-readonly-caret.ts,keyboard-shortcuts.ts,style.css}.

New production: packages/domain/src/rich-table-view.ts (pure keys/permutation/view); packages/editor-ui/src/rich-table-view-extension.ts (decorations/navigation guards); apps/web/src/{rich-table-view-preferences.ts,rich-table-view-controls.tsx}. No package dependency additions. Existing section disclosure storage and domain schema/interchange serializer read-only dependencies; clipboard adapters supply existing serializer a complete or visible fragment. Worker/client/RPC/runtime packages remain read-only. A needed path outside this list requires explicit scope amendment and fresh PRE; no spontaneous worker repair.

New tests: tests/unit/{rich-table-sort.test.ts,rich-table-view.test.ts,rich-table-view-preferences.test.ts}; tests/contracts/rich-block-table-views.test.ts; tests/property/rich-block-table-views.test.ts; tests/e2e/rich-block-table-views.spec.ts; tests/desktop/rich-block-table-views.spec.ts; tests/parity/rich-block-table-views.test.ts; tests/bdd/features/rich-block-tables-stage-2.feature; tests/bdd/steps/rich-block-tables-stage-2.steps.ts; tests/fixtures/editor/rich-table-views/**; tests/fixtures/parity/rich-table-views/**.

Process only: this change/**; later approved docs/phase-control/CURRENT_PHASE.md, docs/source-map.md, docs/ARCHITECTURE.md only on explicit decision change, and main editor-ui/import-export specs only at sync/archive. Stage1 archive is read-only, including its reports and checker inputs.

## Acceptance criteria

1. RTS201–233 independently asserted with no undefined/ambiguous BDD bindings; zero missing/fixture-only assertions. All requested P0/P1/P2 behaviors delivered.
2. Sort saves whole rows with one semantic intention, retains prior typing on local/saved Undo, has no graph/tree/UUID/reference regression and no-op writes. View actions emit zero graph commands/revisions/history events and never reinterpret empty settlement.
3. Reader/editor identical view; no hidden content silently touched. Restore/remap/reset/storage failure cases, composition, selection/ranges, clipboard/full export and legacy guards pass.
4. Keyboard/pointer/accessible names/counts/scopes/focus pass at 360/1280px × zoom0.5/1/2 on page/journal/event; Electron isolated profiles cover restart/pending/stale cases.
5. Original stage1 UI89/BDD43 and retained editor108 are regression baseline, not future invented fixed aggregate counts; all original assertions retained. New tests add to suite, do not replace them. All frozen performance budgets/raw samples pass.
6. Focused tests + property + stage2 BDD/e2e/desktop + stage1 regression + real `pnpm test:parity` + `pnpm verify` + strict change/all validation + executable phase gates pass. Required native unavailability is a blocker, candidate UI is explicitly qualified.
7. Fresh independent POST, actual machine POST, then main-spec sync/archive/integrity and fresh archive review. Previous failed evidence retained. NEXT_PHASE_ALLOWED stays false until another separate handoff. Planning completion is not PRE PASS or implementation acceptance.

## Risks / Trade-offs

- [Нет IDs для rows/columns] → exact local maps, baseline digest, fail-open on unknown changes; не обещать cross-device view continuity.
- [CSS hides node while selection still targets it] → keep-active-row/composition rule, focus guards and view-aware keyboard; no mutation through hidden gaps.
- [Сортировка затрагивает скрытые данные] → explicit all-row label, one Undo, full-document invariant and snapshot tests.
- [Pinned columns + zoom + row isolation] → actual layout/performance tests before acceptance, single semantic DOM, small-height fallback.
- [Личные настройки восприняты как shared] → label «Личный вид на этом устройстве», отсутствие graph sync/export и restore/reset explanation.
- [Mixed rich values] → explicit type, invalid rejection, no inferred dates/numbers; unsupported table disabled with preservation.

## Migration Plan

Нет schema/DB migration и массового переписывания. Ввод preference namespace v1 безопасен при отсутствии/неизвестной версии: полный вид. Sort — обычная schema1 row permutation, читаемая stage1. Откат personal-view UI сбрасывает presentation, данные остаются полными; откат сортировки — обычный Undo/backup, не destructive migration. PRE фиксирует accepted current baseline and changed-file allow-list, а не старый implementation commit stage1 как новый изменённый baseline без проверки.

## Implementation details within the approved decisions

The version-1 local envelope stores the planned filter/hide/pin fields together under `view`, alongside graph/block/tablePath/SHA fields; an optional external-change reset reason survives restart. No canonical content or Undo snapshots enter preference storage. Exact local maps remain derived in-memory metadata until acknowledgement; unknown recovery/root mappings reveal the complete table. Native canonical table/document caches and their unforgeable immutable validation proof remove repeated renderer/session work. They do not own graph mutations; storage/network/worker inputs retain strict validation. The existing semantic command, save, recovery and history paths remain authoritative.

## Width fallback amendment (supplemental PRE PASS: evidence/pre-width-fallback-review.json and actual evidence/phase-pre-width.txt)

Executable RTS226 geometry evidence: viewport39CSSpx < left header60CSSpx at360px/zoom2. Preserve requested pinLeft and compute an ephemeral canPinLeft independently of height-based canPin. Require usable client width >= actual left-header width +24CSSpx when other columns are visible (only the header width when no other column is visible). Width failure suspends only left sticky cells, retains the bounded table viewport to avoid scrollbar feedback, leaves top pinning effective when height permits, announces the reason, and resumes automatically when space returns. Reader/editor share this decision. Viewport flags are never stored, exported or graph-synchronized. Focus scroll converts screen geometry by actual root zoom, and refreshes reveal a focused cell without stealing focus from controls. The matrix must assert both effective pinning or justified width fallback, preserved aria-pressed choice, reader/editor alignment, hidden/resized widths, visible keyboard caret and automatic restoration. All existing height fallback, budgets and fixture contracts remain. The width PRE retained the original16 production paths; the later explicit native-validation repair below adds exactly two paths.

Implementation refinement after retained sort-budget failures: canonical fingerprint bytes remain exactly stableJson. Only deeply frozen plain JSON fragments may be reused across immutable row permutations; mutable, accessor-bearing or non-plain objects follow the uncached canonical serializer. Final UI acceptance uses isolated serial functional/performance invocations and verifies their exact complete test-identity union. No fixture, sample, threshold, Graph authority or production path changes.

Supplemental measurement PRE proposal: the three isolated performance invocations disable Playwright tracing with `--trace=off`, excluding DOM snapshot instrumentation from user-latency sampling. All real inputs, assertions, fixture hashes, seeds, counts and thresholds stay frozen; functional/BDD/Electron tracing remains unchanged. The collector verifies the actual CLI flag. Controlled current-source evidence and attribution limits are recorded in evidence/measurement-amendment.md. Independent supplemental PRE and actual phase:pre are required before this proposed final method is installed; its diagnostic PASS is not final acceptance.

Renderer validation repair after final-5 failure: rejected scroll-control and React boundary-transition hypotheses remain preserved as diagnostics. Exact scope amendment adds existing packages/editor-ui/src/rich-section-extension.ts and new private packages/editor-ui/src/rich-document-validation.ts. Preserve the promoted dependency's initial bytes/hash and all11452 original unowned audit entries; remaining11451 stay unchanged. Memoize original-pass table presence by immutable source identity and pass lifetime in main.tsx. Runtime-check complete row-object permutations with identical first row, document/table markup and other root nodes, consume proofs once and retain only weak bases. Only the section filter's own fully validated native bases can establish validity; unseen or unproved documents use the unchanged full validator, including rejection messages. Worker validation remains unchanged. Contract/property equivalence uses new seed20261124 without changing20261120–20261123. The two passing control-focus regressions remain guards, not evidence of a repaired defect. Fresh independent PRE and actual machine PRE authorize the exact source and audit-count promotion before implementation. No performance threshold, fixture, sample count, native event or parity assertion changes. Full acceptance and POST remain mandatory.

Retained-menu repair: a BasicBlockView editing.menu prop must remain null when a non-table editor menu is closed. Avoid unconditional empty React fragments; table panels remain present only for actual tables. The existing nested journal surface contract and a new owned RTS229 regression both remain mandatory. Scope/validation rules unchanged; fresh PRE and actual machine PRE precede the exact one-expression production repair.

Shortcut-help compatibility repair: Shift+Tab help must explicitly name the first cell among visible cells and the paragraph before the table. Retain the unchanged RBT09 unit assertion and strengthen the existing RTS233 real-dialog regression. Only one copy phrase in the already allowed keyboard-shortcuts.ts changes; no key dispatch or table behavior changes. Run full pnpm verify first in the otherwise unchanged14-command frozen acceptance so legacy regressions are found before expensive UI work. All commands, zero browser retries,146 identities, fixtures, thresholds, samples and parity assertions remain mandatory. Fresh independent PRE and actual machine PRE precede the exact text/process repair.

BDD harness boundary repair: explicitly add only tests/bdd/steps/rich-block-tables-stage-1.steps.ts to scope, preserving original dirty bytes/hash and composing approvals with the prior native scope. Combined scope31, promotions2, remaining inherited11450. Both bindings use fresh owned parents/per-scenario artifacts; stage1 enforces retry0 and skipped/flaky rejection. Runtime evidence audit validates actual CLI policy and artifact containment/checksums. A historical RBT02 timeout trace was lost by the old shared output directory and remains unavailable; preserve its raw failure JSON honestly. Twenty unchanged strict diagnostic cases passed but do not prove the transient cause or replace acceptance. No product/E2E click change is proposed. Fresh independent PRE/actualPRE, focused evidence contract and complete14-command verify-first acceptance remain required.

The BDD harness repair also enforces early failure with Cucumber --fail-fast and Playwright --max-failures=1 in the same14-command runner. Successful acceptance still requires every scenario and all146 UI identities with zero skipped/flaky/retried results. Archive resolution normalizes Windows path separators and recorded absolute-root variants without rewriting report bytes; copied BDD artifacts receive explicit checksum verification.
