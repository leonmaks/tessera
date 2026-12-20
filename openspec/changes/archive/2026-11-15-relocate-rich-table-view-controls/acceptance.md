# Acceptance and evidence

Статус: функциональная приёмка выполнена; исходные критерии и ограничения приведены ниже. Фактические результаты, provenance, полный inventory и ссылки на native отчёты находятся в evidence/final-acceptance.json. Независимый POST и административное закрытие отслеживаются отдельно в tasks.md.

## Observable acceptance

| ID | Критерий и измерение | Проверка |
| --- | --- | --- |
| TVP01–02 | Trigger у нужной таблицы; hover не открывает форму и не меняет selection; keyboard/touch доступны | E2E + contract |
| TVP03 | Open/close не меняет rect таблицы, соседнего абзаца, блока, wrapper height и scrollTop/Left; допуск1 CSS px только округление | E2E geometry |
| TVP04–05 | Позиция соответствует design formula с допуском2 CSS px после2 animation frames; bottom bound, scoped clipping, nested/table scroll, horizontal alignment | unit/property + E2E |
| TVP06–08 | Side/free-area не пересекают visible table rect; separate mode имеет close/return и focus containment; нет spacer/reflow | E2E geometry/focus |
| TVP09 | Одна форма на pane, hover другой таблицы не меняет target; переход через зазор не скрывает trigger | contract + E2E |
| TVP10–12 | Escape innermost-first, recoverable filter draft, preserved IME/new clicked caret, no hidden focus и no scroll jump | E2E + contract |
| TVP13 | All-hidden/headerless/zero-result имеет recovery вне tr; Show all восстанавливает данные | E2E + graph snapshot |
| TVP14–15 | Pins/resize/Undo/stale/empty table/unsupported payload и restart сохраняют прежние контракты | E2E + desktop + retained parity |

Graph snapshots до/после UI-only действий равны; semantic command spy=0, graph revision/history неизменны. Проверять фактический canonical document и DOM, не только screenshot. Overlay не попадает в HTML/Markdown/clipboard/serialization; используется ровно одна semantic table. Applied preference envelope не получает координаты/open/tab/draft.

## Required matrix

- Page, journal-basic, owned-event; reader/editor; automatic/fixed/full-disclosure block heights.
- Browser widths360/1280, height900; zoom0.5/1/2. Дополнительно height190, visual viewport reduction от клавиатуры и touch target44px. Основные geometry/focus сценарии на всей матрице; остальные на1280×900 zoom1, минимум один touch проход.
- 1×1 empty; 3×3; 100×50; headerless/top/left/matrix; first/last position; две таблицы в одном блоке и в соседних блоках; две panes.
- 0/1/10 filter conditions; hide all data, resized columns, unsupported spans/opaque, local root insertion/deletion и foreign replacement.
- Main-pane scroll отдельно от table-local scroll; сочетание horizontal/vertical; sticky app header; table entering/leaving V сверху/снизу. Проходы через точные пороги и ±1px; размеры панели меняются при validation error.

## Retained performance and regressions

Сохранить из stage2 fixed fixtures/sample method: sort100×50 max click-to-local-paint≤300ms; view100×20 p95≤150ms; pinned scroll p95≤50ms, header drift≤2CSS px; stage1 mount≤1500ms, native input p95≤100ms, paste20×10≤1000ms. Использовать20 warmups/100 measurements там, где предусмотрены существующим контрактом; latency worker acknowledgement отдельно, не выдавать за local paint. Trace-off только для трёх performance invocations; functional tracing/harness isolation сохраняется.

Перед RED заморозить exact retained test inventory, новые fixtures и source baseline. Не считать optional skips, retry PASS или диагностические повторы приёмкой. После любой production правки актуализировать freeze и обязательные affected checks, финальная приёмка на одном freeze. У каждого запуска уникальные output/JSON paths; BDD children артефакты копируются до следующего запуска.

Unit/property: finite rect output, horizontal containment, lower-bound priority, short non-overlap, mode stability, no session retargeting. Seed20261115; не менее1000 cases. Contract: cleanup listeners/observers after unmount, no graph calls, no duplicate sort, no dispatch after target invalidation. Все assertions отражают observable outcomes.

## Release gates

Handoff → независимый PRE → actual PRE → BDD/RED/GREEN → focused/full UI + browser worker + desktop + native parity + pnpm verify + strict OpenSpec/boundary checks → OpenSpec Verify → независимый POST → actual POST → sync/archive/fresh archive review. Предыдущие этапы и текущие чужие changes сохраняются по hashes. Не переписывать старые evidence; adaptations старых tests должны быть явно PRE-approved. Никакой автоматической активации следующей фазы.

## CX validation

Предварительные usability задачи: найти настройки второй таблицы в длинном блоке; отфильтровать короткую таблицу и вернуть всё; изменить pin и вернуться к прежней ячейке. Собирать completion rate, время поиска, число случайных закрытий/неверных целей и субъективную ясность. Пока нет участников и baseline, численный CX и улучшение в процентах не заявлять. Human study полезен после functional acceptance и не заменяет обязательные gates.

## Retained dependency scope repair

Явно сохранить и выполнить browser-backed suites automatic-save-conflict, rts216-identity-restoration, table-view-coordinate-options: `pnpm test tests/unit/automatic-save-conflict.test.ts tests/unit/rts216-identity-restoration.test.ts tests/unit/table-view-coordinate-options.test.ts`. Допускаются target-scoped invocation, section navigation и reopening формы после действий, сохраняя causal schedule, все assertions, fixtures, identities и budgets. Editor empty-result focus fallback обязан адресовать новый trigger/control. Проверка TVP13 и прежних RTS223/zero-result обязательна.

## Matrix applicability and test evidence interpretation

Source inspection confirms BasicBlockView automatic/fixed/full height controls are exposed on journal blocks (main.tsx journal-specific props). Page and owned-event blocks use BlockContentView; this change adds no new block-height feature to those surfaces. The 36 real reader/editor width/zoom combinations cover all three surfaces, and additional journal reader/editor fixed/full clipping cases cover the existing height modes; the automatic collapsed journal case checks trigger removal. Pane independence and observer cleanup use the real controller mounted into two isolated DOM main panes because this application currently disables the second sidebar. VisualViewport resize is exercised by reducing its exposed height and emitting its native resize event in a real browser; this is a keyboard-area simulation, not a claim of an OS software-keyboard test. Touch uses a real browser touch context. Human usability scores and OS-specific keyboard confidence require separate participant/device validation and are not claimed by automated acceptance.