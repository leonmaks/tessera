# Tasks

Оператор одобрил реализацию и prerequisite split. Sections 1–2 делегированы add-project-journal-composition, section 3 — add-project-journal-domain, section 4 — add-project-journal-runtime; sections 5–8 принадлежат этому UI/feature carrier. Checkbox отмечается только по фактической полной acceptance owning change. Каждый prerequisite закрывается независимо после своего POST; umbrella остаётся незавершённым до всех 60/71 examples. No gate/test waiver. Runtime admission sources сохранены byte-for-byte в runtime/tdd/deferred-admission и возвращаются в executable tests на runtime handoff.

## 1. Handoff и behavioral RED

- [ ] 1.1 Зафиксировать handoff от `ff007f5`, graph/product decision, baseline pin, неизменяемые predecessor reports, точные layer scopes и модельные классы. Включить в scope новые capability artifacts и явно ограниченные Phase 02/04/06 extensions; установить только первый PLANNING checkpoint. Проверка: `pnpm check:phase-gate` и `pnpm exec openspec validate add-project-tree-and-shared-journal --strict`.
- [ ] 1.2 Перенести подготовленный Gherkin в `tests/bdd/features/project-journals.feature`, добавить реальные steps/fixtures и admission tags PJ01/PJ14; получить observable RED отсутствующего ready provider/capture, не undefined steps/import error. Проверка: `pnpm test:bdd --tags '@project-journals and @admission'`; сохранить команду, exit code и непустой RED.
- [ ] 1.3 Добавить на существующие boundary ports smallest failing composition/identity contract, назначить fresh read-only PRE для первого scope; production до реального PRE не трогать. Проверка: `pnpm test tests/unit/project-journal-composition.test.ts` для structural RED; исходный runtime capture contract — runtime owning checkpoint, затем `pnpm phase:pre` для admission.

## 2. Bounded structural composition и общая история

- [ ] 2.1 После RED/PRE добавить public trusted-worker prepare/composite hook outliner: no commit/history during prepare; one commit для content+typed metadata; клиент не получает raw-write capability и order tokens не создаёт. Проверка: `pnpm test tests/unit/project-journal-composition.test.ts tests/unit/transaction-engine.test.ts`.
- [ ] 2.2 Добавить RED и интегрировать новые compound operations в единую последовательность undo/redo; validate inverse conflicts, не оставлять orphan metadata и не откатывать чужие facts. Проверка: `pnpm test tests/unit/project-journal-composition.test.ts tests/unit/editor-runtime.test.ts`.
- [ ] 2.3 Пройти retained structural scenarios и real outliner/transaction parity; записать фактическое поведение composition, не менять upstream baseline. Проверка: `pnpm test:bdd --tags '@phase-02'`, `pnpm test tests/parity/project-journal-composition.test.ts tests/parity/outliner.test.ts tests/parity/transaction-engine.test.ts` и `pnpm verify`; old two suites остаются test-double, native evidence даёт новый runner.
- [ ] 2.4 Провести независимый structural checkpoint review, обновить source-map только actual public extension и оформить отдельный handoff/PRE к domain scope после truthful POST/sync/archive только composition carrier; umbrella не закрывается. Проверка: `pnpm check:boundaries`, `pnpm phase:post`, затем `pnpm phase:pre` только после нового PLANNING/review record.

## 3. Typed project/event domain

- [ ] 3.1 Добавить BDD/domain RED и pure schema/relationship validators: groups/projects/initiatives, parent/order, cycles, namespace collisions, reserved-definition conflict. Реализовать минимальные planners и first-explicit-mutation bootstrap. Проверка: `pnpm test tests/unit/project-journal-domain.test.ts` и `pnpm test:bdd --tags '@project-journals and @domain'`.
- [ ] 3.2 Добавить RED и реализовать project create/rename/reparent/promote, event kind/title/date/time и exact many-to-many add/remove, duplicate no-op. Проверка: `pnpm test tests/unit/project-journal-domain.test.ts tests/unit/project-journal-atomicity.test.ts`.
- [ ] 3.3 Добавить RED и реализовать field-role/Notes/Minutes templates, Note promotion, new project create-and-link и legacy block promotion через approved composition, без копий текста и повторных commits. Проверка: `pnpm test tests/unit/project-journal-domain.test.ts tests/unit/project-journal-atomicity.test.ts`.
- [ ] 3.4 Добавить random hierarchy/relation invariants и task-facet bridge; установить exact native upstream property/ref mapping для independent oracle. Нельзя production authoritative Maps из isolated services. Проверка: `pnpm test tests/property/project-journal-invariants.test.ts tests/parity/properties-classes.test.ts tests/parity/tasks-journals.test.ts tests/parity/project-journal-identity.test.ts`.
- [ ] 3.5 Пройти domain exit checks, записать actual decision в architecture/source mapping и провести fresh domain POST + отдельный runtime PRE; public behavior conflicts разрешать только explicit decision/executable evidence. Проверка: `pnpm verify`, `pnpm check:phase-gate`, `pnpm phase:post`; после нового reviewed checkpoint — `pnpm phase:pre`.

## 4. Runtime, typed projections и recovery

- [ ] 4.1 Добавить RED на real-file persisted graph UUID, initialization failure/reopen; реализовать additive private semantic initialization до ready, без второй DB authority и без project schema creation на view read. Проверка: `pnpm test tests/unit/workspace-identity-runtime.test.ts tests/unit/journal-runtime.test.ts`.
- [ ] 4.2 Добавить RED и runtime/schema validation новых semantic commands и DTOs; подключить project/task planners к существующей worker queue/DB; durable creation receipt, expectedRevision, same-operation replay/conflict и post-commit isolation. Проверка: `pnpm test tests/unit/project-journal-runtime.test.ts tests/unit/project-journal-atomicity.test.ts tests/unit/editor-runtime.test.ts`.
- [ ] 4.3 Добавить RED и Datalog-backed tree/journal/event projections с graphId/revision/scope, role-union/dedup, direct/descendant scope, legacy day content и query bounds. Проверка: `pnpm test tests/unit/project-journal-query.test.ts tests/unit/editor-query.test.ts tests/parity/query-engine.test.ts`.
- [ ] 4.4 Добавить RED и same-carrier pending capture/metadata intents: immutable request seeds, latest rich drafts, runtime graph binding, creation replay after restart, reversed/missing entity recovery, explicit storage failure. Проверка: `pnpm test tests/unit/capture-intent-codec.test.ts tests/property/capture-intent-invariants.test.ts tests/unit/session-codec.test.ts`.
- [ ] 4.5 Пройти real restart/RPC/authority checks и runtime BDD, actual parity/full verify, then fresh runtime POST и отдельно UI PRE. Проверка: `pnpm test:bdd --tags '@project-journals and @runtime'`, `pnpm test:e2e tests/e2e/browser-worker.spec.ts`, `pnpm test:parity`, `pnpm verify`, `pnpm phase:post`; после reviewed UI checkpoint — `pnpm phase:pre`.

## 5. Tree, shared journal и универсальная карточка

- [ ] 5.1 Добавить UI RED и available project provider, coherent tree/overview/journal navigation. Missing-provider/unsupported fixtures выражают настоящий Given; old identity/assertions не ослаблять. Проверка: `pnpm test tests/unit/project-journal-provider.test.ts` и `pnpm test:e2e tests/e2e/project-journals.spec.ts tests/e2e/workspace-sections.spec.ts`.
- [ ] 5.2 Добавить RED и общий date feed + project journal rows, role labels, direct/rollup/kind/date/Without Project filters, future date capture; legacy daily notes остаются теми же blocks. Проверка: `pnpm test:e2e tests/e2e/project-journals.spec.ts tests/e2e/journal.spec.ts tests/e2e/journal-feed-layout.spec.ts`.
- [ ] 5.3 Добавить RED и immediate provisional capture/recovery pipeline без prerequisite form; held create, held later save, stale retry, storage error и IME completion проходят existing coordinator. Проверка: `pnpm test:e2e tests/e2e/project-capture.spec.ts tests/e2e/workspace-section-save.spec.ts tests/e2e/autosave.spec.ts`.
- [ ] 5.4 Добавить RED и универсальный field shell, typed reference/date/task controls, canonical Notes/Minutes outliner, existing fold/menu/max/focus behavior и inline create-and-link. Проверка: `pnpm test tests/unit/event-fields.test.tsx` и `pnpm test:e2e tests/e2e/event-card.spec.ts tests/e2e/block-content-folding.spec.ts tests/e2e/editor-menu.spec.ts`.
- [ ] 5.5 Добавить RED и literal new route grammar в shared domain table, scope validation, explicit deep link priority, Back/Forward/reload, native modified clicks и desktop allowlist negatives. Проверка: `pnpm test tests/unit/app-routes.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts` и `pnpm test:e2e tests/e2e/project-routes.spec.ts tests/e2e/navigation.spec.ts`.
- [ ] 5.6 Добавить RED и project expansion/filter/selected-event view preferences без текста, active search, restore без caret steal, malformed/deleted fallbacks; сохранить width/visibility lifetime. Проверка: `pnpm test tests/unit/project-journal-view-state.test.ts` и `pnpm test:e2e tests/e2e/project-routes.spec.ts tests/e2e/workspace-section-restore.spec.ts tests/e2e/session-restore.spec.ts`.

## 6. Invariants и retained UI regressions

- [ ] 6.1 Пройти random transition/replay/relations/query permutation suites, проверить seeds/counterexamples и readonly graph invariance. Проверка: `pnpm test tests/property/project-journal-invariants.test.ts tests/property/capture-intent-invariants.test.ts tests/property/workspace-navigation-invariants.test.ts tests/property/workspace-view-state-invariants.test.ts`.
- [ ] 6.2 Пройти universal fields на long/opaque content, keyboard/caret, narrow/zoom/resizer/max-block; screenshots писать в Playwright outputPath. Проверка: `pnpm test:e2e tests/e2e/event-card.spec.ts tests/e2e/caret-stability.spec.ts tests/e2e/block-structure-keys.spec.ts tests/e2e/workspace-section-layout.spec.ts tests/e2e/sidebar-resize.spec.ts tests/e2e/zoom-layout.spec.ts`.

## 7. Real integration и полная проверка

- [ ] 7.1 Добавить и пройти реальные desktop routes/restart/close-with-pending-capture/cross-shell same-UUID scenarios на новой сборке; portable проверять на актуальном пакете. Проверка: `pnpm package:desktop` и `pnpm test:desktop tests/desktop/project-journals.spec.ts tests/desktop/client.spec.ts tests/desktop/cross-shell.spec.ts tests/desktop/session-zoom.spec.ts`.
- [ ] 7.2 Привязать и выполнить все PJ01–PJ60/71 examples; actual command mapping не принимает zero-selected/undefined как evidence, failed aggregate не переименовывать PASS. Проверка: `pnpm test:bdd --tags '@project-journals'` и `pnpm test:e2e`.
- [ ] 7.3 Пройти всю compatibility/verification matrix, записать реальные результаты и границы oracle, подтвердить unchanged pin/source evidence. Проверка: `pnpm test:parity`, `pnpm verify` и `pnpm exec openspec validate add-project-tree-and-shared-journal --strict`.

## 8. Final review и lifecycle

- [ ] 8.1 OpenSpec verify всех requirements/scenarios, verification ledger/source mapping, fresh read-only POST с nonempty current fingerprints и честной моделью; actual machine PASS до closure. Проверка: `pnpm check:boundaries`, `pnpm check:specs`, `pnpm check:phase-gate` и `pnpm phase:post`.
- [ ] 8.2 После всех exit criteria выполнить отдельно разрешённый sync/archive workflow с сохранением post-state snapshots; freeze reports, validate archive, следующую phase не начинать. Проверка: `pnpm exec openspec validate --all --strict` и `pnpm check:phase-gate` после closure.
