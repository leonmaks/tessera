# Tasks

Текущий результат — только planning package; все implementation tasks остаются открытыми. Команды для новых файлов/CLI ниже — контракт будущей реализации, сейчас они не существуют и не запускались. Группы 1–7 выполняются только после нового запроса реализации. Группа 8 требует отдельного разрешения фактической внешней миграции; коммиты, push и объединение историй в этот checklist не входят. Продолжаемая параллельная работа и rich-editor-section не мигрируют.

## 1. Handoff и PRE до реализации

- [ ] 1.1 Зафиксировать отдельный CONTROL handoff, scope tooling/tests/docs, frozen baseline, роли моделей и read-only зависимости прежних фаз; не подменять текущую параллельную фазу. Проверка планирования: `pnpm exec openspec validate add-external-evidence-storage --strict`; handoff содержит точные пути и запрет изменений product code/evidence originals.
- [ ] 1.2 Получить fresh read-only PRE с непустыми fingerprints planning/control, явной оценкой path-security и миграции, затем выполнить `pnpm phase:pre`. До PRE PASS production tooling не менять; прежние архивные reviews не считаются этим PRE.

## 2. BDD и первые RED fixtures

- [ ] 2.1 До production code перенести каждый scenario двух delta specs в `tests/bdd/features/evidence-storage.feature`, добавить steps и карту requirement → scenario → test → result; создать fixtures binary/CRLF/Unicode/long path/ignored log/review/relocation/FAIL/RED/test-double. Проверка: `pnpm test:bdd -- tests/bdd/features/evidence-storage.feature`; сохранить ожидаемый RED с причиной отсутствующей реализации.
- [ ] 2.2 Написать минимальные failing unit и fast-check tests схем, coverage и paths до реализации соответствующего поведения. Проверка RED: `pnpm test -- tests/unit/evidence-manifest.test.ts tests/unit/evidence-inventory.test.ts tests/property/evidence-paths.test.ts`; сохранить seed и исходные fixtures без подгонки expected values.

## 3. Inventory и manifest contract

- [ ] 3.1 Реализовать runtime validation catalog/manifest v1 и read-only `check`, проверку path ownership, digest/size, inline/bundle/member и provenance dirty capture. Проверка GREEN: `pnpm test -- tests/unit/evidence-manifest.test.ts`; unknown schema, replaced manifest и duplicate ownership отвергаются до I/O payload.
- [ ] 3.2 Реализовать inventory полного выбранного evidence-корня и reference closure, классификацию tracked/untracked/ignored, unresolved blockers и повторную проверку frozen capture. Добавить regression для изменения файла и состава во время capture. Проверка: `pnpm test -- tests/unit/evidence-inventory.test.ts`; required ignored log не теряется, изменяемый parallel scope остаётся снаружи.
- [ ] 3.3 Документировать schema, роли inline/payload/excluded и ограничения aliases в `docs/EVIDENCE-STORAGE.md`; проверить команды примера на fixture inventory: `node scripts/evidence/cli.mjs inventory --plan tests/fixtures/evidence-storage/plan.json --out .tmp/evidence-storage/inventory.json`. Выход включает counts/bytes и 100% классификацию выбранных файлов и ссылок.

## 4. Bundles и provider

- [ ] 4.1 До pack/provider кода добавить failing contracts детерминированного pack, sharding/limits, pinned locators, corruption, отсутствующего объекта, 401/403/404, retry и запрета замены опубликованного ID. Проверка RED: `pnpm test -- tests/contracts/evidence-bundle.test.ts tests/contracts/evidence-provider.test.ts`; provider — управляемый локальный HTTP fixture, без GitHub операций.
- [ ] 4.2 Реализовать bounded `tar.gz` codec adapter и pack, закрепить используемую зависимость lockfile; не создавать archive links и не переписывать вложенные zip/bytes. Проверка GREEN: `pnpm test -- tests/contracts/evidence-bundle.test.ts`; повторный pack одного frozen capture даёт одинаковые bytes/digest и установленное покрытие paths.
- [ ] 4.3 Реализовать GitHub storage adapter, pinned asset identity, verified download/cache и отдельную идемпотентную publish-операцию без вызова из verify/restore. Проверка GREEN: `pnpm test -- tests/contracts/evidence-provider.test.ts`; заменённые байты, недоступность и auth errors не дают PASS, credentials не попадают в outputs. Реальный publish здесь не запускать.
- [ ] 4.4 Дополнить документацию cache, offline/fetch, лимитов, backup и provider configuration. Проверка fixture pack: `node scripts/evidence/cli.mjs pack --plan tests/fixtures/evidence-storage/plan.json --out .tmp/evidence-storage/pack`; сравнить inventory coverage и digest по bundle contract.

## 5. Restore и filesystem safety

- [ ] 5.1 До restore кода добавить failing contracts точных bytes/paths, unchanged reports, identical no-op, conflict no-clobber, unsafe members, unknown members, expansion limits, missing/corrupt cache и interrupted retry. Проверка RED: `pnpm test -- tests/contracts/evidence-restore.test.ts`; fixtures не содержат записей вне temp workspace.
- [ ] 5.2 Реализовать validate → cache/fetch → verify bundle → safe staging/extraction → verify files → no-clobber install → full set verification; не полагаться на completion receipt вместо hashes. Проверка GREEN: `pnpm test -- tests/contracts/evidence-restore.test.ts`; truncated/partial restore не даёт готовность набора.
- [ ] 5.3 Добавить Windows adversarial/property tests UNC/drive/ADS/devices/trailing dots/spaces/case aliases, traversal, links/junctions, long paths, path replacement races и overlap locks; сначала RED, затем минимальный fix. Проверка: `pnpm test -- tests/property/evidence-paths.test.ts tests/contracts/evidence-restore-windows.test.ts`; outside-root sentinels и conflicting destination сохраняют bytes.
- [ ] 5.4 Документировать alias compatibility, несовместимые restore sets, interruption/retry и классы ошибок; проверить fixture restore без сети: `node scripts/evidence/cli.mjs restore --catalog tests/fixtures/evidence-storage/catalog.json --set roundtrip --root .tmp/evidence-storage/restored --offline`, затем `node scripts/evidence/cli.mjs check --catalog tests/fixtures/evidence-storage/catalog.json --set roundtrip --root .tmp/evidence-storage/restored`. Fixture cache подготавливается contract harness.

## 6. Verification bootstrap и неизменённые gate guarantees

- [ ] 6.1 До изменения runners добавить failing integration tests локального bootstrap, read-only gate/audit, отсутствующего и повреждённого catalog, stale reviewed artifact, Git scope и model-policy non-regression. Проверка RED: `pnpm test -- tests/contracts/evidence-verification-bootstrap.test.ts`; тесты вызывают gate в отдельном fixture workspace, без переключения общей фазы.
- [ ] 6.2 Встроить локальный cache bootstrap до текущих стадий verify, read-only evidence prerequisite во все gate modes и явный `--fetch` только в restore CLI. Проверка GREEN: `pnpm test -- tests/contracts/evidence-verification-bootstrap.test.ts`; gates пересчитывают локальные fingerprints, не скачивают и не пишут, режим без каталога сохраняет прежние проверки.
- [ ] 6.3 Добавить команды evidence tooling в `package.json` и описать подготовку read-only review в `docs/PHASE-QUALITY-GATES.md` и `docs/EVIDENCE-STORAGE.md`. Проверка: `pnpm check:boundaries` и `pnpm test -- tests/contracts/evidence-verification-bootstrap.test.ts`; текущий model policy и graph/runtime зависимости не меняются.

## 7. Изолированная приёмка tooling и rollback

- [ ] 7.1 Сначала написать failing clean-checkout/rollback contracts; затем реализовать `qualify` и `rollback-check` harness с отдельными temp workspaces, source SHA/overlay fingerprints, online provider fixture и offline повтором. Проверка: `pnpm test -- tests/contracts/evidence-clean-checkout.test.ts tests/contracts/evidence-rollback.test.ts`; manifest и original report hashes совпадают, FAIL/RED/test-double qualification сохранены.
- [ ] 7.2 Выполнить BDD GREEN и qualification полного synthetic fixture set на Windows: `pnpm test:bdd -- tests/bdd/features/evidence-storage.feature` и `node scripts/evidence/cli.mjs qualify --plan tests/fixtures/evidence-storage/plan.json --out .tmp/evidence-storage/qualification.json`. Результат честно различает committed checkout и checkout с fingerprinted overlay, без требования коммита в этом запросе.
- [ ] 7.3 Выполнить parity и полную проверку реализации без ослабления существующих тестов: `pnpm test:parity`, `pnpm verify`, `pnpm exec openspec validate add-external-evidence-storage --strict`. Пройти OpenSpec Verify и fresh read-only POST tooling, затем `pnpm phase:post`; это не разрешает незапрошенную публикацию или очистку originals.

## 8. Фактическая миграция — отдельный разрешённый checkpoint

- [ ] 8.1 После отдельной авторизации выбрать closed changes и зафиксировать owner/repo, read access, independent backup, лимиты и точный `evidence/migration-plan.json`; получить новый PRE на расширенный scope/manifest capture. Проверка: `pnpm exec openspec validate add-external-evidence-storage --strict` и `pnpm phase:pre`; до этого действуют только fixture tests.
- [ ] 8.2 Снять frozen inventory и candidate bundles реальной выбранной области без удаления или изменения originals. Проверка: `node scripts/evidence/cli.mjs inventory --plan evidence/migration-plan.json --out .tmp/evidence-migration/inventory.json` и `node scripts/evidence/cli.mjs pack --plan evidence/migration-plan.json --out .tmp/evidence-migration/pack`; нерешённые ссылки или live parallel dependencies блокируют переход.
- [ ] 8.3 Выполнить разрешённый publish через provider, независимый download и проверку backup; финализировать закреплённые manifests/catalog только после совпадения всех bytes/digests. Проверка: `pnpm test -- tests/contracts/evidence-provider.test.ts` и `node scripts/evidence/cli.mjs qualify --plan evidence/migration-plan.json --fetch --out .tmp/evidence-migration/qualification.json`; qualification использует реальные pinned objects, не local provider fixture.
- [ ] 8.4 Доказать offline restore/rollback каждого выбранного set в раздельных изолированных workspaces и полное покрытие referenced files; сохранить original reports неизменными. Проверка: `node scripts/evidence/cli.mjs rollback-check --plan evidence/migration-plan.json --offline --out .tmp/evidence-migration/rollback.json`; 100% path/bytes/size/SHA и сохранение qualification обязательны.
- [ ] 8.5 Пройти OpenSpec Verify, fresh read-only POST и `pnpm phase:post` по реальным migration manifests и qualification; получить review допуска точечного tracking cutover. До этого originals не удалять и Git tracking не отключать. Проверка: `pnpm verify`, `pnpm test:parity`, `pnpm exec openspec validate add-external-evidence-storage --strict`.
- [ ] 8.6 Только в отдельно разрешённом cutover внести точные tracking/ignore изменения по inventory, без blanket evidence ignore и без переписывания истории; локальное удаление originals не обязательно и выполняется лишь при явном разрешении. Повторить `node scripts/evidence/cli.mjs qualify --plan evidence/migration-plan.json --fetch --out .tmp/evidence-migration/post-cutover.json`, `pnpm verify` и `pnpm test:parity`; обновить rollback-инструкции и получить свежий POST на финальное состояние, поскольку fingerprints изменились.

## 9. Закрытие

- [ ] 9.1 Проверить полный exit checklist design, неизменность historical hashes, результат OpenSpec Verify, свежий POST, соответствие scope и команды: `pnpm exec openspec validate add-external-evidence-storage --strict` и `pnpm phase:post`. Только после выполнения всех обязательных задач sync/archive по отдельному workflow; следующая фаза остаётся выключенной, публикация исходников и объединение Git histories не запускаются.
