# Design — SDD: workspace activity bar

## Context

Мотивация и граница поставки: [proposal.md](proposal.md). Нормативный контракт: [specs/editor-ui/spec.md](specs/editor-ui/spec.md). Под SDD здесь понимается проектирование от спецификации с явными решениями и границами ответственности; документ является Software Design Description для следующего этапа.

Наблюдаемое в текущем коде:

- `apps/web/src/main.tsx` содержит единую `.topbar`, `.shell`, календарь и ordinary-page навигацию внутри одного `.sidebar`, редактор внутри `<main>`. Правая кнопка disabled; правая колонка не реализована.
- `layout.ts`: отдельный `tessera.layout.v1`, `{version:1, sidebarOpen:boolean}`. `session.ts`: `tessera.session.v1` хранит единую session с черновиками. `sidebarWidth` сейчас transient, без сохранения на диск.
- `packages/domain/src/routes.ts` — единая закрытая таблица URL, которой пользуются renderer и desktop-policy. `router.ts` перехватывает первичные клики и немедленно вызывает `goTo`; `main.tsx` запускает settle из route subscription. Требование «settle до смены view» нельзя обеспечить одной новой JSX-панелью: переход должен проходить через общий coordinator.
- Текущий resizer принимает `clientX / zoom` за ширину, потому что левый край sidebar совпадает с краем окна. Новая колонка делает это предположение неверным.
- Журнал и ordinary-page данные уже поступают через один `createEditorClient`. Его `EditorSnapshot` не содержит graphId. Нельзя приписывать текущему API отсутствующее поле или вводить второй client/store ради разделов.
- В рабочем дереве есть изменения `integrate-individual-block-folding`, session codec и rich-block presentation. Это зависимости, которые нельзя заменить старой копией main/session. Перед реализацией нужен отдельный handoff и точная фиксация исходного состояния.

## Goals / Non-Goals

**Goals:** единая навигация разделов, согласованные контексты областей, независимое состояние просмотра, безопасный уход из редактора, совместимые адреса и корректный ресайз.

**Non-Goals:** второй граф, дерево из копий сущностей, новый plugin SDK, новые проектные datoms/команды, task/meeting domain, содержимое правой панели и новые обещания устойчивости при отключении питания. Гарантия перехода относится к подтверждённому save/settle и сохранению отказавшего черновика; она не превращает существующий localStorage session-carrier в crash-proof storage.

## Decisions

### D1. Топология оболочки и визуальный язык

```text
┌──────────────── существующая верхняя панель ───────────────────┐
│ ◧  ←  →  поиск                                  ещё  правая ◨ │
├──────┬──────────────────┬──────────────────────┬───────────────┤
│журнал│                  │                      │               │
│проект│    навигатор     │   основная область   │ правый слот   │
│знания│ выбранного       │   выбранного         │ при наличии   │
│      │ раздела          │   контекста          │ провайдера    │
└──────┴─────────↔────────┴──────────────────────┴───────────────┘
```

Activity bar: 48 CSS px в layout coordinates; отдельная колонка `.shell`, `flex-shrink:0`. Иконки 20px, цели 44×44px, сверху вниз календарь/журнал, папка проектов, книга базы знаний. Использовать существующий кодовый набор `icons.tsx`, sage-палитру приложения; новая внешняя библиотека не требуется. Активный link имеет вертикальный маркер и выделенную поверхность; focus outline и hover отличаются от активности. Верхняя панель, её порядок кнопок, transient status и document breadcrumbs сохраняются. В maximized-block режиме остаётся существующий overlay и явный выход из него.

Наведение не создаёт intention и не завершает editing pass. Tooltip показывается на hover после короткой задержки (300ms) и при keyboard focus; закрывается на pointer leave, blur или Escape. Native anchors, `aria-label`, `aria-current="page"`, декоративные иконки `aria-hidden`; Enter и Tab работают по обычным правилам ссылок. Не выдавать navigation за tablist, не вводить обработчик Space для ссылки. Альтернатива с автоматическим hover-переходом отвергнута пользователем 2026-10-14.

### D2. Section descriptor — внутренний renderer-контракт

В `apps/web/src/workspace-sections.ts` — типизированный статический registry трёх разделов. Descriptor задаёт `id`, label/icon, default root route, правила распознавания адресов, navigator component, main component и optional right-context provider. React-ссылки на компоненты живут в renderer, не в domain. Расширение registry для runtime-плагинов и доступы плагина — отдельный контракт.

Источник адреса — существующий общий router. `activeSection` вычисляется из committed route; stored preference не конкурирует с URL. Один committed navigation snapshot содержит section, route и generation. Три области читают один snapshot, а не три независимо обновляемых `setState`. Контекст right provider: sectionId, route, optional выбранные page/block UUID, authoritative snapshot revision, navigation generation. На completion проверяются generation и route; устаревший ответ игнорируется. Отсутствующий provider не создаёт пустую колонку и сохраняет disabled right toggle.

```mermaid
flowchart LR
  A[Activity bar / links / history] --> N[Renderer navigation coordinator]
  N --> S[Committed section context]
  S --> L[Navigator]
  S --> M[Main view]
  S --> R[Optional right context]
  N --> C[Existing graph client]
  C --> D[Semantic domain commands]
  D --> W[Graph worker: sole authority]
  W --> P[Immutable revisioned snapshots]
  P --> L
  P --> M
  P --> R
```

`apps → graph-client → domain/graph-worker → graph-db/adapters`. UI registry/preferences/coordinator не импортируют graph-db и не исполняют raw writes. Pure route grammar остаётся в `packages/domain`; она не импортирует React/browser APIs. Provider projection — readonly; записи идут через существующие semantic intentions, один operationId на один logical operation.

### D3. Реальные возможности каждого раздела

| Раздел | Navigator | Main | Правая область сейчас |
|---|---|---|---|
| Журнал | календарная полоса, даты, поиск событий по текущим journal pages | existing feed/day editor | отсутствует, toggle disabled |
| Проекты | проектный provider, если подключён | coherent project projection или unavailable | отсутствует, toggle disabled |
| База знаний | ordinary-page tree, поиск, существующая форма создания страницы | existing page index/editor | отсутствует, toggle disabled |

Журнал и База знаний используют один `EditorSnapshot`, существующие `journal-views.ts` projections и `search.keyword`. Фильтрация результатов по page namespace — renderer projection над authoritative snapshot, не новый публичный query API. Входящие результаты search/provider валидируются как `unknown` на boundary. Ordinary-page title вида ISO date не превращается в journal day. Knowledge root `/knowledge` отображает тот же ordinary-page index, который доступен по `/pages`; `/pages/<uuid>` остаётся каноническим адресом ordinary page и сохраняет старые breadcrumbs «Страницы».

Projects provider имеет явные состояния `unavailable`, `loading`, `ready(empty/data)`, `error`; unavailable не означает «в графе точно нет проектов». В первой поставке production provider сообщает unavailable, а contract fixtures проверяют available projection и согласованную смену областей. При подключении будущего доменного provider его tree может показывать `Проект → Журнал → дата → события`, `Задачи`, `Материалы`; это не определяет structural parents графа и не создаёт новые datoms в этом carrier. Полноценная проектная модель требует отдельного OpenSpec изменения. UI показывает пользовательское «Раздел проектов пока недоступен», без технических объяснений и фиктивных create-controls.

Search в доступном разделе открывает его navigator и фокусирует его field. В unavailable Projects Search disabled. Это уточняет ранее безусловный Search reveal только для отсутствующего поискового провайдера; доступные Journal/Knowledge сохраняют прежнюю механику.

### D4. Closed route grammar и remembered targets

Добавить к `AppRoute` только `projects-index` (`/projects`) и `knowledge-index` (`/knowledge`). `hrefFor`, `parseRoute`, `isFirstPartyPath` остаются единым источником разрешённых адресов для web и desktop. Не добавлять wildcard `/projects/*`, encoded/case-insensitive aliases или query-driven route interpretation. Existing request/trustedRenderer policy использует ту же таблицу; её тесты проверяются с новыми roots и всеми прежними refused cases.

Journal addresses → Journal; `/pages`/`/pages/<uuid>`/`/knowledge` → Knowledge; `/projects` → Projects. `/settings` — shell screen, сохраняющий последнее committed section context; при холодном входе без валидного view state — Journal. Не притворяться, что Settings содержит прежний section main; его navigator может сохранить контекст.

Activity bar anchor `href` — последний валидный адрес раздела или его root. Same-section link не закрывает navigator и не завершает editing pass. Прямой не-default URL всегда важнее памяти. На default entry `/` или `/index.html` разрешено восстановление валидного последнего section target (существующий entry/session restore); явные `/journal`, `/knowledge`, `/projects` открывают root, не переадресуются на remembered child. Старые `/pages/<uuid>` и journal UUID mismatch сохраняют свои not-found/namespace пояснения.

### D5. Navigation coordinator и последовательность save

Coordinator в renderer router boundary получает все обычные section/page/Settings link activations и Back/Forward intents. Delegated handler перехватывает только primary unmodified first-party links. Путь перехода:

1. Capture текущего pass: source block UUID, полный canonical draft, source route и pending operation; capture происходит до потери DOM surface.
2. Через общую существующую task/save queue завершить pass (`settleEditing` / commit-loss), затем flush оставшихся pending drafts. Background autosave, blur/outside-click и coordinator используют общий in-flight/coalescing path: они не исполняют три независимые версии settle. Уже подтверждённый non-empty document не создаёт повторную transaction; правила empty leaf/children сохраняются.
3. Worker runtime валидирует semantic payload с operationId и expected revision. Успех обновляет authoritative revision/snapshot существующим client-путём; coordinator не применяет вторую копию graph delta. При отсутствии dirty data — ноль commands/transactions.
4. После acknowledgement записать source view state; выбрать последний ещё актуальный target; одним committed navigation snapshot опубликовать URL/section/layout. Затем восстановить target reading state и запустить его cancellable queries.
5. При отказе оставить source layout, полный draft и visible reason. Stale rejection запускает authoritative reload, но не заменяет draft текстом snapshot. «Повторить сохранение» повторяет сохранённое intention на актуальной revision и только после успеха завершает pending переход.

Состояния coordinator: `idle → leaving → committed` либо `blocked`. Новый target во время leaving заменяет pending destination; source capture и save promise не меняются. Already-current address проверяется до leave. Ended pass не продолжается автоматически при возврате: восстанавливается чтение, focus сохраняется на устойчивой rail/control, а пользователь сам активирует блок. Предыдущая held-focus/application-deactivation механика не должна возвращать focus в размонтированную surface.

**History.** Для app-owned history entries router хранит navigation index в собственном поле history.state, сохраняя чужие поля. `popstate` создаёт target intention, committed view остаётся source до settle. При failure router компенсирует переход `history.go` по известной разнице индексов без push новой entry; компенсация не создаёт второе leave. Для entry без app index применяется `replaceState` к ранее committed source href только в failed-save recovery, с видимой причиной. На неизвестный/неразрешимый direct URL эта компенсация не распространяется. Success отображает target и не записывает ещё одну history entry. Atomicity относится к опубликованному layout; browser URL может кратко отражать pending popstate, но mixed panels не публикуются.

При валидной сохранённой странице её открытие read-only; создание/repair journal day по кнопке календаря сохраняет текущий `journal.open` semantic workflow. WS15 фиксируется существующими canonical nonempty days: навигация не должна маскировать разрешённую доменную empty-day cleanup/creation transaction.

### D6. View-state codec и lifetime

Новый pure codec `apps/web/src/workspace-view-state.ts`, key `tessera.workspace.v1`:

```ts
type SectionId = 'journal' | 'projects' | 'knowledge';
interface SectionViewState {
  href: string;
  mainScrollY: number;
  navigatorScrollY: number;
  expandedNodeIds: readonly string[];
  selectedEntityId: string | null;
}
interface WorkspaceViewState {
  version: 1;
  activeSection: SectionId;
  sections: Partial<Record<SectionId, SectionViewState>>;
}
```

Decode принимает already-parsed `unknown`, строго проверяет version/SectionId/href grammar, соответствие href разделу, конечные неотрицательные scroll values, UUID или provider-defined view-node keys. Запись bounded: до 128 expanded keys на раздел, node-key length ≤128, serialized UTF-8 payload ≤16KiB; превышение сбрасывает самый старый optional expansion state, никогда draft. Persist writer ловит ошибки отдельно от save-status. Runtime widths не входят в payload; default 268px (адаптированный к viewport). Selection/expansion восстанавливаются после проверки по fresh projection. Explicit missing UUID показывает прежний not-found; missing remembered UUID возвращает index. View state не хранит entity titles/documents или draft text.

Существующие `layout.v1`, `session.v1`, `settings` сохраняют свои версии и contracts. Draft/session carrier один: нельзя разнести drafts по трём ключам и переписать `SessionPayload` так, чтобы исчезла pending запись. Session mirror снимается до unmount и остаётся доступен при blocked navigation. Новый restore читает обычную session, затем workspace reading state, но explicit route всегда имеет приоритет. Для нового workspace key malformed payload означает usable defaults.

В текущем editor API нет graphId; prefs, как existing session/layout, привязаны к локальному host storage и фильтруются по его live projection. Этот carrier не вводит graph switching. При будущем подключении нескольких графов нужен отдельный scope/identity контракт; нельзя считать UUID validation идентификацией графа.

### D7. Resize geometry и responsive mode

В side-by-side режиме:

```text
zoom = current root CSS zoom
originVisual = navigator.getBoundingClientRect().left
requestedLayoutWidth = (clientX - originVisual) / zoom
maximumVisual = min(0.70 * viewportWidth,
                    viewportWidth - railVisualWidth - mainMinimumVisual)
```

`mainMinimumLayout=240px`. Минимум Journal измеряется существующим complete-month probe с paddings; другие navigator providers сообщают intrinsic minimum без скрытого calendar probe, base tree minimum 180px. Resizer shell sibling position = rail layout width + navigator layout width − половина handle width. Drag не меняет rail. Capture/cleanup pointerup/cancel сохраняются; provider switch или viewport shrink прерывают drag и снимают capture/listeners. Clamp пересчитывается при zoom/viewport change. Calendar-strip 1/2/3 months продолжает использовать ширину **навигатора**, без rail.

При viewport ≤760px или невозможном диапазоне min/max — overlay navigator в пространстве справа от rail, main под ним; есть close control, Escape закрывает overlay. Opening/closing временного overlay не переписывает глобальную persisted visibility preference desktop layout. Rail остаётся доступен. Если при большой zoom минимальный контент overlay не помещается, его responsive content устраняет лишние paddings и использует единственный calendar; если всё ещё невозможно, overlay допускает собственную horizontal content scroll, но не document/main overflow. Это не меняет desktop minimum-full-calendar контракт; QA обязана проверить переход в fallback. На desktop не вводить horizontal scrolling main; existing clip behavior для unbreakable tokens сохраняется. `prefers-reduced-motion` снимает animation; tooltip/section transitions не анимируют текст editor или focused DOM.

## Risks / Trade-offs

- **Уход из DOM раньше save capture** → central leave guard и regression с нажатием сразу после последнего символа; также empty leaf, меню и IME composition. При активной IME composition переход ждёт `compositionend` и final input; не сохраняет промежуточную композицию как окончательный текст.
- **Конфликт blur, autosave и transition** → одна in-flight операция/coalescing; spy на реально посланные semantic commands и persisted content, не только счётчик render.
- **Новые roots расширяют desktop trust** → literal route grammar + negative fixtures; не менять allowlist на префикс `/projects`.
- **Projects provider пока отсутствует** → честное unavailable. Журнал проекта из обсуждённого макета является следующим доменным carrier, а не fake UI database внутри этого.
- **Локальная память не равна crash durability** → failure paths draft/session отдельно; не обещать новую гарантию отключения питания.
- **Конкурентные правки блока и session** → frozen dependency baseline при handoff; не менять активный phase control ради этого планирования.

## Migration Plan

### Explicit repair admission, 2026-10-14

The required retained folding regression exposes a read-only renderer crash after editing a schema-opaque list: TipTap can omit `content` on an empty nested paragraph. The domain intentionally preserves opaque payloads verbatim. Admit only `apps/web/src/rich-readonly-view.tsx` and its existing unit test for a render-only empty-inline fallback. Do not normalize stored opaque data, weaken domain validation, or edit previous phase evidence. The existing browser assertion remains unchanged; a new unit fixture checks both safe rendering and byte-identical input. A fresh PRE and machine PRE must pass before this repair. Full regressions and POST remain required.

Lifecycle admission also covers only this delta's `openspec/specs/editor-ui/spec.md` sync and `openspec/changes/archive/2026-10-14-add-workspace-activity-bar/**` destination, after POST PASS. The predecessor remains unarchived and read-only.

### Verification fixture boundary repair, 2026-10-14

Final unsandboxed verify exposed an environment issue in `tests/unit/phase-quality-gate.test.ts`: Windows `attrib /s /d` used an absolute directory as its search pattern. Restricting cwd alone did not bound that absolute-path traversal; the focused attempt was cancelled. Sandboxed execution cannot initialize those temporary Git repositories (`verify-environment-diagnosis.log`). Admit only changing that existing invocation to the relative child pattern `.\\*` with `cwd: root`, where `root` is the generated temporary fixture. A separate bounded probe completed in 42 ms. This clears attributes inside that fixture without searching sibling temporary directories. No gate assertion, expected result, scope rule, test timeout, review evidence or machine gate implementation changes. Fresh bounded PRE precedes the corrected test-infrastructure repair, followed by the same full verify command.

1. До реализации: handoff после текущего carrier; зафиксировать source hashes, scope, product deviation, BDD/RED и fresh PRE PASS. Не менять frozen upstream baseline.
2. Additive new roots и новый optional view-state key; старые URL и codecs проходят unchanged-regression tests. Main-spec sync до реализации не выполняется.
3. Реализовать и проверить по [tdd.md](tdd.md), focused RED/GREEN → parity → `pnpm verify` → fresh POST PASS. Архивировать только после всех exit criteria.
4. Rollback снимает rail/coordinator addition и новые root route variants согласованно во всех consumers; граф и old storage не мигрируют. Новый key можно оставить: прежний decoder его не читает. Открытый `/projects` или `/knowledge` в старой версии может показать not-found; старые адреса сохранены.
