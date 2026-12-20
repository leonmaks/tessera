# Design

## Context

Мотивация и пределы текущего запроса — в `proposal.md`. Это план будущего CONTROL-изменения, не активированная фаза.

Наблюдаемая интеграция:

- `scripts/phase-quality-gate.mjs` читает локальные `reviewedArtifacts` и пересчитывает SHA-256. Удалённая ссылка не удовлетворяет этому контракту.
- `scripts/verify.mjs` последовательно запускает boundaries, specs, gate audit, typecheck и Vitest. Evidence prerequisite нужно выполнить до этих стадий. Прямые gate-вызовы остаются read-only.
- `.gitignore` скрывает `*.log`; часть необходимых исходных логов не видна через обычный Git inventory. Snapshot evidence может содержать вложенные копии прежнего evidence.
- Старые relocation maps связывают active/archive пути, иногда отчёты содержат абсолютные пути прежних worktrees. Это контекст происхождения, а не разрешение записи за пределами workspace.
- Git HEAD `14bb4077f89d4c43be28e6ad2ed57914a8799fed` не описывает все локальные файлы. Capture обязан фиксировать dirty state и hashes реальных байтов; SHA HEAD нельзя выдавать за коммит этих данных.

Основные зависимости контракта: `openspec/specs/phase-quality-gates/spec.md`, `compatibility-oracle/spec.md`, `repository-harness/spec.md`, `docs/PHASE-QUALITY-GATES.md`, roadmap и `upstream/baseline.json`. Накопленные противоречия review-model формулировок не входят в этот scope; действующие решения model policy не изменяются.

## Goals / Non-Goals

**Goals:** разнести исходники и тяжёлые payloads; сохранить возможность доказать byte-for-byte равенство и разрешить исторические пути; воспроизводить проверки на Windows и в изолированном checkout; работать offline при наличии проверенного cache; иметь проверенный rollback.

**Non-Goals:** очистка старой Git history, dedup существующих исторических отчётов путём их редактирования, графовые backup/sync, новый upstream oracle, изменение UI/rich-editor-section, старт следующей фазы. В этом запросе также исключены код, фактическое размещение данных и любые Git mutations.

## Decisions

### 1. Основной Git хранит индекс, отдельный репозиторий — bundles

Предлагаемые пути в основном репозитории:

| Путь | Роль |
| --- | --- |
| `evidence/catalog.json` | Версия каталога, закреплённые пути и SHA-256 manifests, состав именованных restore sets |
| `evidence/manifests/<change>/<capture-id>.json` | Неизменяемый manifest конкретного capture |
| `evidence/migration-plan.json` | Явные разрешённые корни, закрытые изменения, классификация и лимиты; не credentials |
| `docs/EVIDENCE-STORAGE.md` | Порядок inventory, получения, восстановления и rollback |
| `.cache/evidence/` | Локальный disposable cache по digest; уже игнорируемый корень |

Тяжёлые данные — release assets отдельного configurable GitHub repository. В locator фиксируются hostname, repository identity, release ID/tag и asset ID/name; прямой истекающий URL получается при fetch и не служит идентичностью. Имена assets включают SHA-256, публикация действует как write-once: существующий объект проверяется, удаление/замена не автоматизируются. GitHub-администратор технически может удалить asset; digest обнаруживает подмену, но не обеспечивает доступность. До миграции нужна независимая проверенная резервная копия bundles и manifests.

Credentials получает только provider adapter из окружения/credential helper, они не попадают в manifests, URL и логи. Private storage допустим при наличии read-доступа у всех нужных проверочных сред. Публикация не является частью restore или verify.

Альтернативы: обычный Git сохраняет около 93 тысяч новых payloads и их историю; LFS сохраняет столько же pointer-путей и требует другой инфраструктуры; временные CI artifacts не выбираются как единственная долговременная копия. Отдельное release-хранилище позволяет ограничить bundle-границы и явно проверить восстановление.

### 2. Manifest описывает логические файлы, не только архив

Планируемая schema version 1:

| Поле | Содержание |
| --- | --- |
| `schemaVersion`, `evidenceSetId`, `changeName`, `captureId` | Версия и стабильная идентичность capture |
| `provenance` | source repo/HEAD, dirty flag, inventory digest, run IDs/time, pinned upstream SHA, исходная qualification без усиления |
| `files[]` | `path` с `/`, исходный регистр, `bytes`, lowercase SHA-256, `role`, `storage` inline либо bundle/member |
| `bundles[]` | `id`, `format`, compressed bytes/SHA-256, expanded bytes/member count, pinned provider locator |
| `references[]` | report path и JSON field/text reference → целевой path/digest; unresolved запрещены |
| `relocations[]` | Явные historical path → captured path/digest aliases с источником решения; без редактирования original report |

`catalog.json` закрепляет hash полного manifest; manifest закрепляет hashes bundles и файлов. Каталог проверяется относительно выбранного доверенного checkout/review; SHA-256 не доказывает авторство или истинность PASS. Self-hash циклы исключены. PRE/POST этого storage-изменения fingerprint каталог, manifests, code и fixture outputs обычным способом.

`inline` означает, что файл остаётся обычным файлом основного Git и также проверяется по manifest. В него попадают planning, канонические reviews/results и малая карта scenario/test/result. Расширение `.json` не определяет роль. Копии исходников внутри evidence остаются payloads; actual production source никогда не восстанавливается из bundle.

Для большого массива — один manifest на change/capture; каталог остаётся коротким. Одинаковый digest может использоваться в разных логических путях, но версия 1 не вводит глобальную dedup-БД. Manifest не ссылается рекурсивно на «текущий» изменяемый каталог и не включает генерируемые cache/bundles в собственный inventory. Размер экономии не прогнозируется до pack.

### 3. Capture — замороженная область, не сканирование всего диска

Inventory объединяет файловую enumeration выбранных evidence-корней, Git tracked/untracked/ignored metadata и reference closure известных схем (`reviewedArtifacts`, relocation/content manifests, command/result maps). Неизвестная схема ссылок останавливает финализацию с конкретным unresolved item. Классификация каждого найденного файла и каждой ссылки явная; исключение допускается только с причиной и не может удалить dependency проверяемого отчёта.

Перед hashing фиксируется список; после hashing проверяются повторный список, размеры и hashes capture. Изменение состава либо байтов требует нового capture, а не обновления hashes старого manifest. Inventory выводит counts/bytes по категориям и конфликтам. Исторический замер из proposal — ориентир, не ожидаемое количество для новой проверки.

В первый migration plan включаются только согласованные закрытые changes. `rich-editor-section` и продолжаемая параллельная работа не изменяются и не мигрируют. Ссылка из выбранного набора на ещё изменяемую зависимость даёт blocker; сначала выбирается уже существующий неизменяемый snapshot или область сужается новым явным plan. Самостоятельно создавать snapshot параллельного чата нельзя.

Нормализованный repo-relative path — логическая идентичность, bytes не нормализуются. Если двум историческим captures нужен разный digest по одному пути, они являются несовместимыми restore sets и проверяются в разных изолированных workspaces. Нельзя выбрать «последнюю версию» и скрыть конфликт.

### 4. Bundle-формат и публикация

Выбран `tar.gz` с обычными файлами, детерминированным порядком members и фиксированными archive timestamps/metadata. Codec изолирован adapter-интерфейсом; реализация и её зависимость должны пройти path/property/limits contracts и быть закреплены lockfile. Не использовать системный `tar` как непроверяемый обход этих проверок.

Группировка по change/capture, затем стабильное разбиение по отсортированным путям. Стартовые конфигурируемые пределы: 512 MiB compressed, 2 GiB expanded и 50 000 members на bundle. Превышение одного файла требует явного увеличения лимита и нового manifest, без молчаливого chunking или пропуска. Лимиты provider проверяются отдельно до upload; актуальные квоты не зашиты в контракт. Встроенные trace.zip сохраняются без изменения байтов.

Порядок будущего publish: pack во временный локальный файл → SHA-256 и size → upload в отдельный репозиторий → независимый download → повторный SHA-256 → финализация locator/manifest/catalog. Локальный prepared manifest без проверенного locator не становится опубликованным restore set. Сбой upload оставляет оригиналы и candidate, retry проверяет уже существующий объект. В текущем запросе эта последовательность только описана.

### 5. Restore — проверка и ограниченная файловая установка

Планируемый интерфейс: `node scripts/evidence/cli.mjs <inventory|pack|publish|check|restore|qualify|rollback-check>`. Все параметры и manifests валидируются на runtime boundary. `check` всегда read-only. `restore` использует cache; сеть включается только через `--fetch`, `--offline` её явно запрещает. CLI принимает `--catalog`, `--set` и `--root`; migration-команды требуют отдельный `--plan`. `publish` — отдельная внешняя mutation-команда, запускаемая только в разрешённом migration checkpoint.

Последовательность изменения файлов:

1. Проверить catalog/manifest digests, схемы, restore set и allowlist. Допустимы только управляемые evidence-пути; `.git`, `.agents`, `.codex`, source, phase control и пользовательские данные запрещены.
2. Зафиксировать lock на workspace/set и целевые пути. Проверить весь список назначения и существующие файлы до установки. Идентичные файлы — no-op; отличающиеся — conflict, без `--force`.
3. Получить bundle в staging под разрешённым cache root, проверить compressed size/SHA-256. По cache key нельзя доверять имени: digest пересчитывается.
4. Проверить archive headers, полный список, лимиты и типы members; распаковать в staging. Проверить SHA-256/size каждого файла; неожиданные members запрещены. Переход через symlink/reparse в cache или destination отвергается, в том числе при повторной проверке перед записью. Проверки подмены путей покрываются adversarial tests; отсутствие требуемых filesystem гарантий даёт ошибку.
5. Создать родительские директории и установить только проверенные отсутствующие файлы атомарной файловой операцией без замены existing destination. Повторно проверить containment и conflict при установке, чтобы гонка не перезаписала файл.
6. Повторно сверить **весь** set, затем записать receipt с manifest digest и результатом. Receipt — диагностический cache, не доказательство вместо hashes. Освободить lock.

Атомарность обеспечивается на уровне отдельного файла и допуска набора к проверкам: частично восстановленный set не даёт PASS. Crash может оставить корректные новые файлы; retry проверяет их и продолжает. Он не откатывает и не удаляет файлы пользователя. Просроченный lock требует доказательства отсутствия writer, без слепого удаления. Параллельные restores разных sets с общими путями сериализуются либо дают busy/conflict.

Windows проверяется специально: UNC/drive/ADS, case-fold collisions, reserved devices/trailing dots/spaces, traversal, junctions, hardlinks, длинные пути. Unicode paths сохраняются; неоднозначные filesystem aliases отвергаются, не переименовываются. Старые абсолютные пути остаются provenance; их явный root-relative alias допустим только внутри разрешённого evidence root с тем же digest. Не восстановимые таким образом исторические ссылки остаются blocker, а не поводом переписать отчёт.

Ошибки стабильны по классам: `MANIFEST_INVALID`, `OBJECT_UNAVAILABLE`, `INTEGRITY_MISMATCH`, `UNSAFE_PATH`, `PATH_CONFLICT`, `RESTORE_INCOMPLETE`. Ошибка несёт set/path/object ID без credentials; ни одна не превращается в PASS/skip.

### 6. Bootstrap сохраняет существующий gate

`scripts/verify.mjs` получает prerequisite, который проверяет выбранный по control/reference closure restore set, восстанавливает только недостающие payloads из проверенного локального cache и затем запускает прежние стадии в прежнем порядке. Если cache отсутствует, ошибка печатает явную restore-команду с `--fetch`. Автоматического network fallback нет. В fresh read-only review сначала выполняется явный restore оператором в подготовленный workspace, затем reviewer вызывает read-only checks.

`scripts/phase-quality-gate.mjs` во всех режимах только проверяет prerequisites и существующие файлы. Он не заменяет `sha256(file)` на digest из manifest, не исключает произвольные файлы из scope и не меняет model eligibility. Отсутствие каталога означает прежний полностью локальный режим; повреждённый существующий каталог — FAIL.

Проверяемый набор — зависимости текущей проверки, а не все когда-либо созданные archives. Для полного аудита существует `check --all`, который сообщает несовместимые historical sets и требует их раздельной qualification. Managed payloads, впоследствии точечно игнорируемые Git, продолжают проверяться evidence prerequisite; изменение inline/catalog/source продолжает учитываться обычным Git scope. Blanket ignore `**/evidence/**` запрещён.

Dependency direction: verification/gate → evidence service → manifest/path/codec/provider/filesystem adapters. Эти модули находятся в tooling `scripts/evidence/` и не импортируются runtime/domain packages. Графовых транзакций нет; единственный mutation path — описанный restore файлов и отдельная будущая публикация. Graph worker authority и семантические команды приложения не затрагиваются.

### 7. Проверки и критерии выхода

До реализации написать `tests/bdd/features/evidence-storage.feature` и failing fixtures. Permanent fixtures включают бинарные bytes, CRLF/LF, Unicode/long paths, ignored log, canonical review с локальными hashes, relocation aliases, FAIL/RED/test-double reports, corrupted bundle, unknown schema, traversal/link/collision archives и interruption. Исторические originals для fixtures не редактируются; синтетический fixture не называется upstream execution.

Unit/property/contract проверяют coverage, стабильность pack, runtime schemas, safe extraction, provider retries, cache, locks/conflicts, readonly audit, unchanged gate rejection и rollback. Provider test double — локальный управляемый HTTP endpoint, без GitHub credentials. Clean-checkout qualification запускает CLI subprocesses в отдельном Windows workspace с отсутствующими payloads и фиксированным source state; затем выполняет offline retry и проверку historical hashes. Git paths в этом harness используют per-command `core.longpaths=true`, без изменения глобального config. Если реализация ещё не закоммичена, source overlay и его hashes фиксируются отдельно и результат честно помечается как изолированный checkout с overlay, а не чистый committed clone.

Приёмка: 100% файлов/ссылок выбранного inventory классифицированы; 100% необходимых payloads восстанавливаются с прежними path/bytes/size/SHA; archived reports неизменны; повреждение и недоступность блокируют проверки; safe audit ничего не записывает; конфликтующий файл не перезаписывается; fresh PRE/POST, OpenSpec Verify, `pnpm test:parity` и `pnpm verify` проходят без ослабления утверждений. Новых UI behavior нет, поэтому новый Playwright product scenario не требуется: сохранённые trace artifacts входят в byte-round-trip fixtures; существующий product corpus остаётся обязательным по исходным exit criteria.

## Risks / Trade-offs

- Удаление внешнего объекта или утрата read-доступа → независимая проверенная копия до миграции, offline cache, периодический запуск check только по отдельному запросу; автоматизация здесь не создаётся.
- Закреплённый manifest тоже можно подменить вместе с payload → trusted checkout и review fingerprints остаются основанием доверия; hashes не выдаются за подпись.
- Неполные старые relocation maps или недоступные source snapshots → конкретный blocker по пути; без подделки ожидаемых hashes или исторического PASS.
- Большой manifest/restore time и сохранение дублей → sharding по capture и измерение pack/restore; глобальная dedup не нужна для первой версии.
- Параллельные writers и Windows path aliases → frozen plan, preflight плюс повторные проверки, locks и отдельные workspaces для несовместимых sets.
- История основного Git уже содержит часть evidence → эта миграция снижает будущий рост, но не обещает уменьшить старые commits.

## Migration Plan

1. Сейчас: создать только OpenSpec planning package. Shared control, файлы evidence и правила Git остаются прежними.
2. После отдельного запроса реализации: согласовать CONTROL handoff и точный scope, зафиксировать модели/plan, получить fresh read-only PRE. Разработать и проверить tooling на fixtures до обращения к настоящему хранилищу.
3. Создать candidate inventory только выбранных закрытых changes, сохранить оригиналы. Конкретный owner/repo, доступ, backup path и provider limits фиксируются в конфигурации перед внешней операцией.
4. Только после отдельного разрешения фактической миграции: создать/использовать storage, publish, независимый download, сформировать финальные manifests; выполнить isolated checkout qualification и rollback-check. Никакой автоматической очистки источника.
5. Получить fresh read-only POST по реализации и результатам восстановления. Затем отдельно разрешённый cutover может внести точечные tracking/ignore изменения и, при необходимости, удалить исходные локальные payloads. История не переписывается, повторная полная приёмка обязательна. Коммиты/push требуют своего разрешения.
6. Rollback: остановить cutover, восстановить исходные пути из сохранённых originals либо проверенных backup/bundles, сверить inventory и вернуть локальный режим bootstrap/tracking. Нельзя молча пропустить внешний prerequisite; изменение конфигурации rollback проходит проверку и review. Пока rollback не доказан, originals остаются.

## Open Questions

- Конкретные owner/repo, credential source и путь независимого backup выбираются при активации внешней миграции. Схема locator, byte contract и тестовый план от этих значений не зависят; сейчас никакое хранилище не создаётся.
