# Evidence Storage Specification Delta

## Purpose

Обеспечить долговременное отдельное хранение проверочных артефактов и проверяемое восстановление их исходных путей и байтов без изменения исторического смысла проверок.

## ADDED Requirements

### Requirement: Inventory covers the complete selected evidence closure

Inventory SHALL учитывать tracked, untracked и ignored файлы в явно выбранной области evidence и транзитивные ссылки известных review, relocation и result manifests. Каждый обнаруженный файл SHALL иметь единственную классификацию: оставляемый в основном Git, внешний payload или явно исключённый с причиной. Неразрешённая ссылка, неизвестный формат ссылок или изменение файла во время capture SHALL блокировать финализацию inventory. Незавершённая параллельная работа SHALL оставаться вне миграции.

#### Scenario: Ignored evidence is required by a report
- **GIVEN** выбранный отчёт ссылается на `.log`, игнорируемый Git
- **WHEN** создаётся inventory
- **THEN** файл SHALL попасть в карту покрытия с размером и SHA-256 независимо от `git status`
- **AND** отсутствующий целевой файл SHALL блокировать финализацию, а не исчезать из карты

#### Scenario: Capture races a parallel writer
- **GIVEN** выбранный файл изменился между началом capture и повторной проверкой
- **WHEN** inventory финализируется
- **THEN** операция SHALL завершиться ошибкой с путём файла
- **AND** активные изменения параллельного чата SHALL оставаться нетронутыми

### Requirement: Main repository retains reviewable metadata

Основной репозиторий SHALL сохранять planning-артефакты, канонические PRE/POST, итоговые результаты и карту scenario → test → result, manifests и инструкции восстановления. Тяжёлые вложения SHALL отбираться по роли и полной карте ссылок; расширение либо размер сами по себе SHALL NOT переносить канонический отчёт во внешнее хранилище. Отчёт, содержащий тяжёлые данные, SHALL сохраняться целиком до отдельного решения, без редактирования ради переноса.

#### Scenario: Canonical JSON report contains large content
- **GIVEN** канонический PRE/POST является большим JSON-файлом
- **WHEN** строится план размещения
- **THEN** отчёт SHALL остаться в основном Git с исходными байтами
- **AND** автоматическое правило для всех JSON SHALL NOT отправить его во внешний payload

### Requirement: Versioned manifests pin bytes paths and provenance

Манифест SHALL иметь версию схемы, идентификатор набора, change/run provenance, закреплённый source commit и upstream baseline, а также для каждого файла исходный относительный путь, размер в байтах, SHA-256 и способ получения (`inline` либо конкретный bundle/member). Для каждого bundle SHALL фиксироваться размер, SHA-256, формат и однозначный versioned locator. Каталог в основном репозитории SHALL закреплять SHA-256 каждого manifest; self-hash SHALL NOT использоваться. Неизвестная версия, дублирующийся путь, неоднозначное покрытие или некорректный digest SHALL отвергаться.

#### Scenario: Manifest validation precedes retrieval
- **GIVEN** manifest с неизвестной версией либо двумя владельцами одного пути
- **WHEN** запрошено восстановление
- **THEN** команда SHALL завершиться ошибкой до загрузки или записи payload

#### Scenario: Manifest was replaced
- **GIVEN** каталог закрепляет SHA-256 manifest
- **WHEN** байты manifest отличаются от закреплённых
- **THEN** проверка SHALL завершиться ошибкой независимо от доступности bundle

### Requirement: Storage references are stable and content verified

Внешний provider SHALL адресовать bundles закреплёнными объектами отдельного хранилища и SHALL проверять размер и SHA-256 полученных байтов. Mutable `latest`, имя ветки и истекающий download URL SHALL NOT служить единственным locator. Повторная публикация одинакового объекта SHALL быть идемпотентной; замена байтов опубликованного идентификатора SHALL отвергаться. Проверенный cache SHALL позволять offline-восстановление; недоступный provider, отказ доступа и отсутствие cache SHALL давать явную ошибку, без PASS или пропуска обязательного evidence.

#### Scenario: Asset bytes changed behind a stable locator
- **GIVEN** release asset доступен, но отличается от SHA-256 в manifest
- **WHEN** клиент получает bundle
- **THEN** bundle SHALL быть отвергнут до распаковки
- **AND** старые ожидаемые hashes SHALL остаться неизменными

#### Scenario: Offline restore from cache
- **GIVEN** provider недоступен и cache содержит bundle с ожидаемыми размером и SHA-256
- **WHEN** запрошено offline-восстановление
- **THEN** клиент SHALL восстановить файлы после полной проверки bundle и файлов
- **AND** отсутствие либо повреждение cache SHALL привести к ошибке

### Requirement: Restore recreates exact historical bytes and paths

Восстановление SHALL создавать обычные файлы по закреплённым исходным путям, сохраняя исходные байты, регистр имени, размер и SHA-256; нормализация line endings и перекодирование запрещены. Существующий идентичный файл SHALL приниматься без перезаписи; существующий отличающийся файл SHALL блокировать восстановление без изменения его байтов. Relocation aliases SHALL задаваться явно с ожидаемыми hashes; отчёты SHALL NOT переписываться для замены старых путей. Исторический абсолютный путь SHALL NOT разрешаться вне workspace автоматически.

#### Scenario: Historical report resolves after restore
- **GIVEN** неизменённый отчёт с `reviewedArtifacts` по прежнему относительному пути и manifest этого evidence
- **WHEN** bundle восстановлен в разрешённую область workspace
- **THEN** по прежнему пути SHALL находиться файл с прежними байтами и ожидаемым SHA-256
- **AND** отчёт SHALL сохранить свой исходный SHA-256

#### Scenario: Local content conflicts
- **GIVEN** путь назначения уже содержит отличающиеся байты
- **WHEN** запрошено восстановление
- **THEN** команда SHALL сообщить конфликт и завершиться ошибкой без перезаписи
- **AND** повторный запуск с уже идентичными файлами SHALL быть успешным без изменения этих файлов

### Requirement: Restore confines writes and rejects ambiguous archives

Клиент SHALL проверять manifest и весь список archive members до установки. Запись SHALL ограничиваться явным allowlist evidence-путей внутри выбранного workspace. Traversal, absolute/UNC/drive пути, NTFS alternate streams, symlinks, hardlinks, junction/reparse переходы, зарезервированные Windows имена, неописанные members, дубликаты и case-insensitive коллизии SHALL отвергаться. Объявленные ограничения размеров, числа файлов и распакованных байтов SHALL проверяться до установки и при streaming extraction. Восстановление SHALL NOT писать production source, phase control, Git metadata или runtime graph data.

#### Scenario: Unsafe or colliding path
- **GIVEN** bundle с `../`, NTFS stream, ссылкой либо парой `a.json`/`A.json`
- **WHEN** запрошено восстановление на Windows
- **THEN** набор SHALL быть отвергнут без записи по конечным путям
- **AND** файлы вне разрешённой evidence-области SHALL остаться неизменными

#### Scenario: Unlisted member or excessive expansion
- **GIVEN** archive содержит неописанный member либо превышает закреплённый лимит распакованных байтов
- **WHEN** выполняется проверка распаковки
- **THEN** установка SHALL быть заблокирована и evidence SHALL NOT считаться восстановленным

### Requirement: Interrupted restores never count as complete

Клиент SHALL проверять bundle до распаковки и каждый файл до установки, сериализовать конфликтующие restore и фиксировать завершение только после повторной проверки всего выбранного набора. Прерывание SHALL сохранять исходные файлы; полностью проверенные новые файлы могут остаться для идемпотентного продолжения, но неполный набор SHALL NOT считаться успешным. Ошибки SHALL различать malformed manifest, unavailable object, integrity mismatch, unsafe path, conflict и incomplete restore.

#### Scenario: Restore is interrupted during installation
- **GIVEN** часть новых файлов установлена и процесс прерван
- **WHEN** проверяется готовность набора и затем запускается retry
- **THEN** первая проверка SHALL завершиться ошибкой до полной сверки
- **AND** retry SHALL проверить уже установленные файлы и завершить восстановление без перезаписи отличающегося содержимого

### Requirement: Migration and rollback preserve evidence meaning

Изменение размещения SHALL сохранять все выбранные исходные файлы до публикации и независимого доказательства полного восстановления. Отключение их Git tracking либо удаление локальных оригиналов SHALL требовать отдельной авторизации фактической миграции, полного покрытия inventory, fresh read-only POST и проверенного rollback. Автоматическое удаление или переписывание существующей истории SHALL NOT выполняться. Восстановление SHALL сохранять результаты FAIL/RED/PASS, provider identities, baseline, seeds и `test-double`/upstream qualification; digest доказывает байты, а не подлинность review или новый PASS.

#### Scenario: Migration has no clean restoration proof
- **GIVEN** bundles подготовлены, но проверка в изолированном checkout не завершена
- **WHEN** предлагается удалить оригиналы или перестать отслеживать их Git
- **THEN** переход SHALL быть заблокирован, а оригиналы сохранены

#### Scenario: Rollback restores a failed parity run
- **GIVEN** inventory включает FAIL, RED и `test-double` evidence
- **WHEN** выполнен rollback из проверенного bundle
- **THEN** исходные пути и bytes SHALL совпасть с inventory
- **AND** старые статусы и квалификация SHALL остаться неизменными без новой заявки на совместимость
