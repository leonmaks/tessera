# Tasks

## 1. Handoff and PRE before implementation

- [ ] 1.1 На отдельном handoff выбрать этот change фазы07 для пакета01+04, зафиксировать BASE_COMMIT, dirty-path fingerprints, allowlist design D5, cross-phase решение D7 и честные model classes. Проверить план: `pnpm exec openspec validate rich-editor-section-01 --strict`; до переключения не запускать production-работу.
- [ ] 1.2 Выполнить новый свежий read-only PRE с fingerprints всех обновлённых artifacts и проверкой optional summary-level schema, rollback, caret/menu scope и модели; после оформления выполнить `pnpm phase:pre`. Предыдущее PRE не покрывает расширенный scope; требуется PRE PASS, не собственное одобрение implementer.
- [ ] 1.3 Проверить наличие совместимой версии extension без upgrade стека: `pnpm view @tiptap/extension-details@3.31.4 version peerDependencies --json`. Недоступность/несовместимость — stop и пересмотр плана до новой PRE, не подмена версии.

## 2. BDD and first semantic RED

- [ ] 2.1 Перенести 31 BDD scenario IDs (RES01-01…18, RES04-01…13) из change в tests/bdd/features и написать исполняемые предметные steps; fixtures — `tests/fixtures/editor/rich-editor-section-01.json` и permanent `tests/fixtures/editor/rich-editor-section-caret-ack.json`. Проверка привязки: `pnpm test:bdd -- --tags @rich-editor-section-01 --dry-run`; dry-run не означает acceptance PASS.
- [ ] 2.2 Добавить first RED из tdd.md на существующей editor schema, убедиться в семантической причине: `pnpm test -- packages/editor-ui/src/rich-section-extension.test.ts --maxWorkers=1`; сохранить фактический RED в evidence. До этого production не менять.

## 3. Section document lifecycle, tests first

- [ ] 3.1 Добавить red cases RES01-01…08 и bounded structural properties; команды: `pnpm test -- packages/editor-ui/src/rich-section-extension.test.ts --maxWorkers=1` и `pnpm test -- tests/property/rich-editor-section.test.ts --maxWorkers=1`. Ожидания утверждаются до production.
- [ ] 3.2 Подключить совместимую Details dependency, scoped extension, insert/unwrap/guards и локальное disclosure без canonical mutation. Довести проверки3.1 до GREEN теми же двумя командами; дополнительно `pnpm check:boundaries`. Summary-level codec расширять только отдельно по D7 после schema RED.
- [ ] 3.3 Добавить red real-browser cases RES01-01…08, RES01-14…17, затем подключить controls общего меню, read-view event isolation, focus/keyboard и оформление. Проверка: `pnpm test:e2e -- tests/e2e/rich-editor-section.spec.ts --workers=1 --retries=0`. Не объявлять успех только по schema unit test.
- [ ] 3.4 Написать schema RED из tdd.md для RES04-08…09/13: independent summary levels, legacy ordinary/no rewrite и rejection нулевых/невалидных levels; выполнить `pnpm test -- tests/unit/rich-section-style-codec.test.ts --maxWorkers=1` и сохранить семантическое падение до codec edit.
- [ ] 3.5 Реализовать только D7 additive attrs.level schema/type/codec, проверив обычное и H1…H6 summary-представление без изменений общего heading contract; GREEN: `pnpm test -- tests/unit/rich-section-style-codec.test.ts tests/unit/rich-sections.test.ts tests/unit/rich-roundtrip.test.ts --maxWorkers=1`.
- [ ] 3.6 Добавить RED editor-command/property/UI cases RES04-01…07/10…12, включая доказанную DOM-каретку, неверную multi-row/stale цель, independent A/B/body и delayed-ack regression. Команды: `pnpm test -- packages/editor-ui/src/rich-section-style.test.ts tests/property/rich-editor-section.test.ts --maxWorkers=1` и `pnpm test:e2e -- tests/e2e/rich-editor-section.spec.ts --grep RES04 --workers=1 --retries=0`.
- [ ] 3.7 Реализовать единый selector в существующем верхнем меню, mapped caret-row intention, menu synchronization, caret restoration и индивидуальное read/edit Hn; убрать глобальный/per-section selector scope. Довести те же команды3.6 до GREEN; дополнительно `pnpm check:boundaries`. Сохранить неизменность текста/marks/других rows и title level при unwrap.

## 4. Save, failure and compatibility, tests first

- [ ] 4.1 Написать red contract/UI fixtures RES01-09…13/18 и RES04-07…09/11/13 для existing semantic runtime, independent-level save/reload, rejected/stale persistence, no-op/undo/publications, hidden refs и acknowledgement/caret; выполнить `pnpm test -- tests/unit/rich-editor-section-save.test.ts tests/contracts/rich-editor-section.test.ts --maxWorkers=1`.
- [ ] 4.2 Интегрировать lifecycle через существующую очередь сохранения, сохраняя invariant worker-only authority; GREEN: `pnpm test -- tests/unit/rich-editor-section-save.test.ts tests/contracts/rich-editor-section.test.ts --maxWorkers=1` и `pnpm test:e2e -- tests/e2e/rich-editor-section.spec.ts --workers=1 --retries=0`. Если нужен repair worker/parser/domain — stop и новый scope/PRE.
- [ ] 4.3 Добавить и выполнить реальные desktop restart/keyboard/menu-style cases RES04-04…05/08/11: `pnpm test:desktop -- tests/desktop/rich-editor-section.spec.ts --workers=1 --retries=0`. Файл находится в testDir desktop config; skipped/zero-tests PASS не принимается.
- [ ] 4.4 Добавить bounded upstream invariant comparisons с одним approved native worker fixture adapter из design D6, фактическим native undo и honest provenance; перед PRE отдельно доказать runtime feasibility. Проверка: `pnpm test -- tests/parity/rich-editor-section-invariants.test.ts --maxWorkers=1`. Нормализованный sibling order и собственные token-preservation checks не приравнивают opaque token bytes разных движков; недоступный executable oracle оставляет exit непрошедшим.
- [ ] 4.5 Выполнить наблюдаемые BDD, а не только синтаксис: `pnpm test:bdd -- --tags @rich-editor-section-01` и focused `pnpm test:bdd -- --tags @rich-editor-section-04`. Все 31 IDs RES01-01…18/RES04-01…13 должны иметь исполненные assertions; заглушки/пропуски запрещены.

## 5. Integration exit and POST

- [ ] 5.1 Проверить неизменные codec/export regressions: `pnpm test -- tests/unit/rich-sections.test.ts tests/unit/rich-document-schema.test.ts tests/unit/rich-roundtrip.test.ts tests/unit/rich-export.test.ts --maxWorkers=1`; затем `pnpm test:parity` и `pnpm verify`. Любой FAIL — hard stop; после двух неуспешных fixes одного дефекта выполнить root-cause analysis.
- [ ] 5.2 Выполнить `pnpm exec openspec validate rich-editor-section-01 --strict` и `pnpm check:phase-gate`, затем OpenSpec Verify по skill и свежий read-only POST с fingerprinted evidence/actual commands; после оформления выполнить `pnpm phase:post`. Не менять evidence ради PASS.
- [ ] 5.3 Sync/archive выполнять только после всех exit пакета01+04, POST PASS и archive eligibility по archive skill; проверка перед действием: `pnpm phase:post`. `NEXT_PHASE_ALLOWED` остаётся false; backlog02/03/05…15 автоматически не начинается.
