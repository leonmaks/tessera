# TDD — project tree and shared journals

Статус: implementation planning с одобренным prerequisite split, не GREEN report всей функции. Composition/domain закрыты собственными независимыми checkpoints; runtime/UI ещё не реализованы. Первые runtime admission assertions и два binding были выполнены с EXPECTED RED и byte-preserved под runtime/tdd/deferred-admission до owning checkpoint. `bdd/project-journals.feature` — подготовленный полный Gherkin для переноса при apply. Delta содержит PJ01–PJ60: 60 declarations, 71 examples. IDs должны оставаться одинаковыми в normative spec, Gherkin и выбранных checks.

## Admission и правила RED

Runtime owning checkpoint восстанавливает сохранённый `tests/bdd/features/project-journals.feature`; structural prerequisite использует собственные CO01–CO10 contracts. Runtime checkpoint создаёт/расширяет и реальные steps до production. Given подготавливает граф через semantic fixtures или изолированный test DB с последующим закрытием до старта worker; When вызывает реальный command/UI action; Then читает persisted facts/DTO/DOM. Alias P/E в examples разворачивается в fixture UUID до `hrefFor`; route grammar не принимает буквальные P/E. При трёх типах PJ08 обязательно выполняются meeting/task/note, PJ37 — четыре адреса × две shell.

Runtime06 closure выбирает только собственные PR01–PR12 через `@project-journals and @runtime-carrier`. Исходные60/71 examples сохраняются без изменения сценариев/тегов и остаются pending full UI acceptance07, включая @runtime-сценарии с address/navigation/navigator/main/visible-error outcomes. Codec/coordinator/worker tests доказывают их runtime aspects, а не полный нормативный PJ PASS. Старые два API admission bindings — только partial capability probes. Полный `@project-journals` и все исходные UI outcomes обязательны в итоговой7.2; ни один сценарий не удалён и не ослаблен.

Undefined steps, missing import, unexported runner path, zero selected tests и одно только наличие файла **не** считаются behavioral RED. Первые positive contract checks можно ставить на существующий `createEditorRuntime.execute`/query: новый semantic intent отклоняется действующей закрытой schema, тогда как желаемое поведение требует успешного результата и одного commit. Это честное наблюдение отсутствующей capability. Unit/property тест pure planner подключается после admission API; случайные generated invariants должны ловить конкретную нарушенную структуру, а не просто импорт.

Порядок каждого bounded цикла: BDD → smallest failing contract/unit/property/UI assertion → записанный RED → fresh PRE admission → minimum implementation → focused GREEN → соответствующий real parity → checkpoint full verification. Нельзя менять expected values, seeds, fixtures, timeout/tolerance или reports только ради PASS. После двух неуспешных исправлений одной причины — root-cause classification до новой production edit.

## Минимальные тесты и полная traceability

Пути ниже — **планируемые** tests, они не создаются этим planning turn. Каждый PJ имеет primary check; runtime/UI добавляют проверку целого pipeline, не подменяют primary generic suite result.

| PJ | Smallest assertion / primary planned test | Дополнительное доказательство |
|---|---|---|
| 01 | `project-journal-query.test.ts`: ready empty tree, R unchanged after initialized runtime | browser available Projects без sample data; missing-provider condition отдельно |
| 02–06 | `project-journal-domain.test.ts`: create/type/parent/order/name collision; promote retains ID; reparent descendants; rejected cycle facts equal before | SQLite runtime transactions, randomized tree sequences, browser tree controls |
| 07–08 | `project-journal-query.test.ts`: four projections resolve one event/content-ID set for each kind | `project-journals.spec.ts`: general/A/B/Knowledge DOM and persisted UUIDs |
| 09–12 | `project-journal-domain.test.ts`: set cardinality, exact add/remove, duplicate no-op, invalid target | real SQLite fact counts and journal query rows; property fuzz |
| 13–14 | `project-capture.spec.ts`: real immediate typing without prerequisite title/project; project prefill | runtime creation metadata/body belong to single event |
| 15 | `capture-intent-codec.test.ts`: untouched provisional session is not sent | browser no transaction after opening/dismissing |
| 16–17 | `capture-intent-codec.test.ts`: retain valid provisional body seed; preserve operation identity/newer document | browser held first ACK + reload, **file-backed** worker restart/lost ACK |
| 18 | `project-journal-atomicity.test.ts`: failed plan/transaction leaves facts+revision unchanged, one commit only | real SQLite invalid assertion rollback; worker failure-port test clearly labelled injection |
| 19 | `project-journal-runtime.test.ts`: two equal display titles create different page/body IDs | browser labels, ordinary-title collision guard; no page lookup coalescing |
| 20–21 | `project-journal-domain.test.ts`: real-date validation and literal HH:mm projection independent of host zone | query grouping, date display preference no-mutation browser regression |
| 22–23 | `project-journal-query.test.ts`: date-role union keyed `(E,D)`; three dates vs one coalesced row | task rows open same editor UUID; controlled scheduled/deadline edits |
| 24–25 | `project-journal-runtime.test.ts`: existing task facet is only source; repeat one operation | existing `tasks-journals.test.ts` pinned oracle plus browser/query propagation |
| 26–28 | `project-journal-atomicity.test.ts`: legacy bytes/IDs unaffected; day cleanup excludes E; subtree promotion preserves B descendants and updates page | full legacy journal fixtures, promotion undo and references, outliner parity |
| 29–31 | `event-fields.test.tsx`: disclosure no write; Minutes shares M block IDs; typed participant dedupe + label resolution | `event-card.spec.ts`: multi-context minutes save, tree/own fold independent, keyboard/toolbar |
| 32–34 | `project-journal-runtime.test.ts` + `capture-intent-codec.test.ts`: reject/stale retains intention; ACK only clears matching older draft | `project-capture.spec.ts`: held/refused input, actual navigation, IME and final caret/text |
| 35–36 | `project-journal-query.test.ts`: immutable revision/scope, late result discarded, full facts unchanged on reads | actual provider + navigator/main context, pinned UUID/no-mutation oracle |
| 37–39 | existing `app-routes.test.ts` extended closed grammar + `project-routes.spec.ts` | `tests/desktop/project-journals.spec.ts`: literal roots/detail reload, trust/negative paths, Back/Forward |
| 40 | `project-journal-view-state.test.ts`: total codec, bounded positions/UUID refs, no draft bytes | restore scroll/filters/expansion without focus steal; unsupported/invalid prefs |
| 41 | `project-journal-domain.test.ts`: incompatible reserved definitions reject entire plan | runtime schema bootstrap once; absent schema on read remains absent |
| 42 | `project-journal-atomicity.test.ts`: one shared ordered history; content undo before association undo | runtime creation/reparent/promotion undo+redo, IDs retained, conflict inverse refusal |
| 43–44 | `project-journal-query.test.ts`: direct vs rollup explicit, no duplicate `(E,D)`, future day selection does not create node | browser kind/date/descendant filters and future capture |
| 45 | `project-journal-runtime.test.ts`: absent entity is not a validated create intent | explicit not-found route; stale row reload, no auto-resurrection |
| 46–47 | `project-journal-domain.test.ts`: supported note promotion retains blocks; unsupported conversion rejects all facts | meeting/task field shell after commit and preserved notes |
| 48 | `project-journal-runtime.test.ts`: normal blank-leaf cleanup keeps event/labelled root | retained Escape/Ctrl+Enter empty-leaf/empty-parent fixtures on event content |
| 49 | `project-journal-query.test.ts`: deterministic date/time/UUID ordering and no partial over-limit results | property permutations and exact same persisted state |
| 50 | `project-journal-provider.test.ts`: explicit unsupported capability before accepting input | unavailable Projects retains existing normative condition, no fixture-only fake persistence |
| 51–52 | `capture-intent-codec.test.ts`: foreign graph and reversed creation recovery-only | two real DBs, worker restart after undo, original draft remains selectable/copyable |
| 53–54 | `workspace-identity-runtime.test.ts`: persisted graph UUID, reopen no new identity commit, conflict failure atomic | real SQLite reopen, copied graph same identity, distinct graphs distinct IDs, browser/desktop runtime ownership |
| 55 | `project-journal-atomicity.test.ts`: create-and-link single complete transaction, not page then relation | browser inline create without leaving card; collision leaves no project/relation |
| 56 | `project-journal-query.test.ts`: date correction changes row groups, not blocks | browser switch all/A/B after acknowledged metadata edit |
| 57 | `project-journal-runtime.test.ts`: operationId replay different semantic payload rejects before any commit | post-restart conflict, no stale-revision loophole |
| 58 | `project-journal-provider.test.ts`: malformed UUID/scope/version reply never publishes | last good context plus recoverable error; raw event content still accessible |
| 59 | `capture-intent-codec.test.ts`: quota/serialization failure returns explicit failure and keeps memory draft | browser held create + storage exception, copyable full text, no successful-save message |
| 60 | `project-capture.spec.ts`: first create ACK preserves the exact editor DOM node and inside-text selection | latest document unchanged, one event row, no automatic URI/context switch |

## Что проверяется в слоях

**Pure domain.** Typed class/property constraints, parent DAG, membership target kind/existence, title/date/time bounds, legal kind promotion, deterministic bootstrap plans. No React/browser/SQLite dependency. Compare before/after full fixture facts on every rejected operation. Structural order only через предоставленный order port; негативный payload со сгенерированным UI token отклоняется.

**Atomicity/history contract.** Observe the real commit stream, not just final UI. Every compound action gives exactly one committed revision/operationId and no intermediate page-without-properties. No-op repeat link gives zero commits. Prepare failure never registers history. Undo/redo covers structural and metadata facts together in operation order; latest unrelated properties survive inverse. This tests a semantic behavior rather than exact implementation helper calls.

**SQLite runtime.** Temporary file with consistent owner lifecycle. Seed fixture DB closed before worker owns it; reopen only after actual worker close. Test lost response after durable commit, worker restart, replay of frozen intent, newer draft update, operation conflict and reverse-before-recovery. Failure injection before commit tests queue/retention and is labelled injected; it is not sold as a power-loss/physical-I/O oracle. Actual engine rollback/recovery remain covered by existing transaction tests.

**Query contracts.** Seed matching typed facts, execute actual Datalog-backed provider query and validate DTO at both boundaries. Validate canonical UUID sets and all graph facts/revision before/after view reads. Cache generation ordering tested with manually deferred promises and actual section controller, not arbitrary sleeps. Assert DTO revision equal to used snapshot; mismatched base triggers reload. Query limits never yield misleading partial rows.

**UI.** Actions through native accessible links/buttons and existing editor. Stable readiness/geometry preconditions precede hover/scroll; save acknowledgement is an observable condition rather than `waitForTimeout` hoping debounce finished. New feature tests do not change old logical expectations. Existing WS07 unavailable-provider fixture must explicitly express missing/unsupported capability now that a real provider is installed; its assertions remain. Do not repoint the normative empty-state scenario to sample projects.

**Desktop/browser.** New routes are allowlisted once in domain grammar and checked against actual request/trust adapters. Real Electron restart/close uses existing owner; independent shells share canonical DB via the established host boundary. Native modified clicks and max-block/zoom/sidebar flows retained. Synthetic IME testing is labelled application-event handling, not native OS certification.

## Property-based invariants

Plan `tests/property/project-journal-invariants.test.ts`, `tests/property/capture-intent-invariants.test.ts`:

- Random create/reparent/promote project sequences maintain one-parent acyclic tree, UUIDs, generated ordering and untouched content ownership.
- Random add/remove across projects maintains a unique UUID set; unlink never changes event blocks, and general/date rows deduplicate independently of association count.
- Random valid/invalid dates, scheduled/deadline overlaps, kind filters and descendant toggles preserve `(E,D)` role union and canonical order.
- Random interleavings of create/ACK/newer body/metadata/stale retry/reload never lose a valid latest draft, replay another graph's intent or resurrect reversed creation.
- Fuzz unknown session/query inputs and optional storage failures: total decoder, safe bounded intent metadata, no raw datoms, no silent rich-text truncation and no content in view preferences.
- Random compound undo/redo sequences maintain structural+metadata consistency; stale inverse cannot overwrite foreign facts.

Use checked-in seeds/counterexamples only as reproducible evidence, never adjust seed or generator just to obtain GREEN. Property tests supplement concrete regression fixtures.

## Differential / compatibility plan

Freeze `upstream/baseline.json` at `be800f171172c259d4dd942346e4d247a0783738`. Existing real fixtures are `tests/parity/outliner.test.ts`, `properties-classes.test.ts`, `tasks-journals.test.ts`, `query-engine.test.ts`, `transaction-engine.test.ts`; current `workspace-navigation-graph.test.ts` demonstrates independent pinned DB execution via `run-pinned-upstream.mjs` and `deps/db` test helpers.

New `tests/parity/project-journal-identity.test.ts` SHALL independently materialize the shared **base observables** in candidate and pinned DB: page/block UUID and rich content, typed node references, subtree move and read-only projection choices. Compare normalized canonical user entities/ref sets, with the source mapping of native upstream properties recorded. Tessera graph-identity metadata, project/event class names, new URLs/date roles/card UX are product extensions and not raw-fact upstream equivalence claims. The normalization must not omit a divergent user field to pass. If native mapping cannot be established from pinned executable evidence, stop with an explicit capability qualification rather than use a JS fake oracle or label `compatible:false` as execution.

No upstream implementation code is copied. Exact mapping/probe is delivered at the Phase 04 checkpoint before accepting related production behavior; existing field/reference semantics already exercised by pinned properties/tasks fixtures remain mandatory.

## Commands and evidence

Commands assume root and planned tests exist after admission. `pnpm test` takes paths directly; do not insert `--` before Vitest paths. For Windows complex regex patterns use direct Node Playwright CLI or a body-free exact test name; zero selected checks fail the binding.

```powershell
pnpm test:bdd --tags '@project-journals'
pnpm test tests/unit/project-journal-domain.test.ts tests/unit/project-journal-atomicity.test.ts
pnpm test tests/unit/project-journal-runtime.test.ts tests/unit/workspace-identity-runtime.test.ts tests/unit/capture-intent-codec.test.ts
pnpm test tests/unit/project-journal-query.test.ts tests/unit/project-journal-provider.test.ts tests/unit/project-journal-view-state.test.ts tests/unit/event-fields.test.tsx
pnpm test tests/property/project-journal-invariants.test.ts tests/property/capture-intent-invariants.test.ts
pnpm test:e2e tests/e2e/project-journals.spec.ts tests/e2e/project-capture.spec.ts tests/e2e/event-card.spec.ts tests/e2e/project-routes.spec.ts
pnpm build:desktop
pnpm test:desktop tests/desktop/project-journals.spec.ts tests/desktop/cross-shell.spec.ts tests/desktop/client.spec.ts
pnpm test:parity
pnpm verify
pnpm exec openspec validate add-project-tree-and-shared-journal --strict
```

RED/GREEN logs belong to this admitted change and must be nonempty with actual exit codes. Playwright screenshots/traces use `test.info().outputPath`, never historical evidence destinations. New tests must not overwrite prior source evidence. Full failed aggregates remain failed even if a precisely diagnosed fixture repair passes later; composite coverage requires explicit reviewer qualification and accurate command rows.

Completion requires all PJ rows bound and run with concrete outcomes; focused and retained suites, actual browser/worker integration, real desktop, full parity+verify, honest fresh PRE/POST and actual machine gates. No new public compatibility is claimed merely because the UI compiles.
