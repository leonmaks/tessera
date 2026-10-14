# TDD specification — add-workspace-activity-bar

## Status and source of truth

Это план RED/GREEN, а не отчёт о выполненных тестах. Нормативные требования — `specs/editor-ui/spec.md`; Gherkin — `bdd/workspace-sections.feature`; конструкция — `design.md`. Production code и executable test suites в этом planning turn не изменяются. После handoff feature переносится в `tests/bdd/features/workspace-sections.feature`, steps — в `tests/bdd/steps/workspace-sections.steps.ts`.

Под TDD понимается test-driven development: сначала минимальный тест с проверяемым assertion failure, затем smallest implementation, затем refactor при сохранении поведения. Ошибка отсутствующего файла допустима как первый RED smoke, но для admission требуется хотя бы одно поведенческое assertion failure на существующей оболочке, например отсутствующий section link или незавершённый save до показа target. Существующие guards нельзя удалять ради зелёного результата.

## Traceability

| BDD ID | Наблюдаемое поведение | Минимальный RED / test file | Дополнительная защита |
|---|---|---|---|
| WS01–WS04 | порядок, геометрия, hover, click, keyboard | `tests/e2e/workspace-sections.spec.ts`: rail bounds, links, tooltip, URL/pass unchanged | browser accessibility roles; Enter without mouse |
| WS05–WS09 | layouts, namespaces, unavailable/ready provider, absent right column | `tests/unit/workspace-section-context.test.ts` + e2e | ordinary/journal UUID fixtures, no sample data |
| WS10 | старый asynchronous result не меняет контекст | `tests/unit/workspace-section-context.test.ts`: deferred response A after B | `tests/property/workspace-navigation-invariants.test.ts`: generation ordering |
| WS11–WS13 | last input, reject, stale/retry | `tests/unit/workspace-navigation.test.ts`: deferred save gate + real browser persistence assertion | `tests/e2e/workspace-section-save.spec.ts`; reload semantic content, не только DOM |
| WS14–WS16 | latest target, no duplicate commit, no-op | `tests/unit/workspace-navigation.test.ts`: two intents share leave; current address bypasses leave | command count + graph revision + canonical snapshot |
| WS17–WS18 | old/new addresses, closed trust grammar | дополнить `tests/unit/app-routes.test.ts`; добавить roots в `tests/unit/desktop-policy-close-bounds-zoom.test.ts` | `tests/desktop/workspace-sections.spec.ts`; negative trust fixtures |
| WS19–WS22 | history, modifier handling, direct-link priority, Settings | `tests/unit/workspace-navigation.test.ts` + `tests/e2e/workspace-sections.spec.ts` | browser Back/Forward with delayed/rejected save, URL/layout both checked |
| WS23–WS24 | независимая память и restart | `tests/unit/workspace-view-state.test.ts` + `tests/e2e/workspace-section-restore.spec.ts` | navigator/main scroll separately; no stolen focus |
| WS25–WS27 | malformed, deleted UUID, quota/private mode | `tests/unit/workspace-view-state.test.ts`: unknown payloads, unsupported version, missing entity | no throw/graph command; unrelated draft status is not changed |
| WS28–WS30 | width lifetime, visibility, active search | `tests/e2e/workspace-section-layout.spec.ts` | existing layout store codec stays unchanged |
| WS31–WS32 | overlay, scroll, max-block exit | `tests/e2e/workspace-section-layout.spec.ts` | 320/480/760/1024/1440 widths; existing zoom/block-layout guards |
| WS33–WS34 + 4 resize regressions | content minima, cap, origin offset, zoom | `tests/unit/workspace-layout.test.ts`: offset width formula and impossible range | дополнить `tests/e2e/sidebar-resize.spec.ts`; calendar strip thresholds |

## RED cases before production

1. **Activity bar smoke.** В реальном UI потребовать три section links с указанными names, order и `aria-current`. Исходная оболочка должна падать на отсутствии controls, а не из-за отсутствия browser dependency.
2. **Leave gate.** Source has a draft; semantic save promise deliberately unresolved; request target; assert committed section/route/main still source. Resolve save; assert all regions target. Reject save; assert source, retained full draft and reason. Store fake обязан проверять command payload/UUID/revision, не подменять widget UI.
3. **Route table.** `parseRoute('/projects')` and `parseRoute('/knowledge')` need literal accepted variants; `/Projects`, `/projects/extra`, `/projects%2f`, `/knowledge?x=1`, `//knowledge` stay undefined. Single trailing slash follows existing normalization. Old routes assert unchanged values. `hrefFor` round-trip remains total over supported variants.
4. **Resize offset.** Given visual rail right edge 62.4 at zoom 1.3 and clientX 412.4, request sidebar layout width `(412.4-62.4)/1.3`, not `412.4/1.3`. Browser verifies boundary, rail and main bounds within existing ±2px tolerance; no weakened tolerance.
5. **View codec.** Valid round-trip; unsupported versions/malformed route/NaN/Infinity/negative scroll/oversized keys fail safely; no draft/document fields retained; width absent from encoded payload. Copy-on-decode avoids reference mutation. Filter a deleted remembered UUID without issuing create.

## Meaningful invariants (fast-check)

`tests/property/workspace-navigation-invariants.test.ts` генерирует section intentions, deferred save/reject/retry, provider completions и history traversal:

- Каждая опубликованная комбинация navigator/main/right относится к одной committed generation.
- Section-only traversal при clean graph оставляет canonical snapshot/revision прежними.
- Текст черновика привязан к source UUID, а не target selection; failure его не стирает.
- Latest-intent publication соответствует последнему pending target; old result не откатывает контекст.
- Одна content operation не появляется второй раз от coordinator + blur + autosave; проверяется persisted operation/content outcome.
- Per-section history/scroll/width state не протекает в другой раздел; width сбрасывается только на restart/default reset, не на обычный переход.

`tests/property/workspace-view-state-invariants.test.ts` генерирует parsed unknown data и валидные bounded snapshots: decode total, encode/decode preserves admitted fields, no entity/draft payload; generic strings не превращаются в trusted URLs. Seeds/failing counterexamples сохраняются как permanent fixtures; генератор не подгоняется под PASS.

## Browser and desktop observations

- Последний символ до 700ms autosave: проверить посредством authoritative reload / local worker snapshot, включая multiline + rich document. Не считать DOM text доказательством persistence.
- Source editing surface capture до pointer-induced blur; menu shown/hidden; переход с empty leaf, empty parent with children и уже autosaved content. Expected empty-leaf settle следует existing spec, а WS15 использует только existing nonempty canonical pages.
- IME composition: начать composition, запросить переход, закончить composition и final input; именно final content сохраняется перед target. В blocked state editor остаётся работоспособным.
- Refused save, host unavailable, stale revision: source context, draft, visible reason, explicit retry. Никаких discard dialogs; navigation state не является save acknowledgement.
- History success не создаёт лишнюю entry. Failed popstate компенсируется без navigation loop; unknown-state entry recovery тестируется отдельно. Modifier clicks проверяются через факт отсутствия локального interception, не разрешение desktop popup.
- Для available project/right provider использовать controlled contract fixture; production Projects без provider должен показывать unavailable. Fixture не превращается в «реализованную проектную модель».
- Ширины 320, 480, 760, 1024, 1440; normal/narrow overlay, panel hidden, long labels, no document/main horizontal scrolling. Desktop zoom 0.5, 0.7, 1, 1.3, 2.0; дополнительно narrow+large-zoom fallback и reduced motion. Drag:pointercancel, resize во время drag, смена раздела во время drag; старые listeners/capture сняты.
- Sidebar state/restart: старый `tessera.layout.v1` остаётся читаемым. Нельзя менять existing unit expectations на version 2 ради нового view store.
- E2E fixtures, которые раньше создавали ordinary page из смешанного navigator на `/`, адаптируют **подготовку**: открывают `/pages` или Knowledge Base перед существующей формой. Assertions сохранения/keyboard/caret/namespace не ослабляются и не удаляются.

## Verification commands

После создания указанных будущих test files выполнять команды из корня репозитория. Не ставить дополнительный `--` после `pnpm test`: существующий script уже вызывает Vitest `run`.

```powershell
pnpm exec openspec validate add-workspace-activity-bar --strict
pnpm test:bdd --tags "@workspace-sections"
pnpm test tests/unit/workspace-navigation.test.ts tests/unit/workspace-section-context.test.ts tests/unit/workspace-view-state.test.ts tests/unit/workspace-layout.test.ts tests/unit/app-routes.test.ts tests/unit/layout-store.test.ts tests/unit/session-codec.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts
pnpm test tests/property/workspace-navigation-invariants.test.ts tests/property/workspace-view-state-invariants.test.ts
pnpm test:e2e tests/e2e/workspace-sections.spec.ts tests/e2e/workspace-section-save.spec.ts tests/e2e/workspace-section-restore.spec.ts tests/e2e/workspace-section-layout.spec.ts
pnpm test:e2e tests/e2e/app-shell.spec.ts tests/e2e/sidebar-resize.spec.ts tests/e2e/navigation.spec.ts tests/e2e/autosave.spec.ts tests/e2e/session-restore.spec.ts tests/e2e/caret-activation-reset.spec.ts tests/e2e/caret-stability.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/block-content-folding.spec.ts tests/e2e/zoom-layout.spec.ts
pnpm build:desktop
pnpm test:desktop tests/desktop/workspace-sections.spec.ts tests/desktop/session-zoom.spec.ts
pnpm test tests/parity/workspace-navigation-graph.test.ts tests/parity/outliner.test.ts tests/parity/tasks-journals.test.ts tests/parity/transaction-engine.test.ts
pnpm test:parity
pnpm verify
pnpm check:phase-gate
pnpm phase:post
```

`workspace-navigation-graph.test.ts` — новый integration/differential fixture: candidate и pinned reference получают **одинаковые существующие semantic commands**, navigation UI не отправляет дополнительных commands; normalized canonical graph unchanged. Для Tessera-only activity bar нет upstream UI oracle. Real upstream invocation/provenance сохраняется честно; отсутствие executable oracle означает blocker, а не PASS от mock. Rich document round-trip guards входят в focused unit regression и полную verify, source baseline не обновляется.

## Exit criteria

Все 34 WS scenarios, четыре retained resize scenarios и три retained sidebar scenarios имеют executable binding и green evidence; traceability не имеет пропусков. Минимальный RED сохранён до production edits. Browser и desktop проходят new roots/trust, typed content after transition и recovery. Existing parity/verify/gates и fresh POST review проходят; pre-existing blockers не скрыты, baselines/tolerances не ослаблены. Только после этого разрешены sync/archive; подготовка документов сама по себе не удовлетворяет exit.


## Handoff traceability repair (2026-10-14)

The delta contains 41 declared scenarios (44 examples after WS18 expansion).
Retained sidebar slide/visibility map to `tests/e2e/app-shell.spec.ts`:
`shell: the sidebar slides away and back, and the state survives a reload`.
Retained Search reveal maps to `shell: Search reveals a hidden sidebar and focuses its field`.
These three are explicitly carried in planning and executable Gherkin, alongside WS01–WS34 and four resize regressions. Before PRE the smallest genuine rail and save-before-navigation assertions must fail against the existing app; remaining focused RED/GREEN cases are added before each related production behavior.
