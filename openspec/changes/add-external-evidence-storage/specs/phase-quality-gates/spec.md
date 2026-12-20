# Phase Quality Gates Specification Delta

## ADDED Requirements

### Requirement: External evidence is materialized before verification

Verification и PRE/POST gates SHALL требовать наличие всех необходимых внешних evidence по закреплённым локальным путям с совпадающими SHA-256. Обычный verification bootstrap SHALL восстанавливать отсутствующие managed payloads только из проверенного cache, а отсутствие cache SHALL давать ошибку с явной командой восстановления; сетевое получение SHALL требовать явного режима fetch. Сам gate, включая safe audit, SHALL оставаться read-only, не скачивать и не восстанавливать файлы. Успешный manifest-check SHALL NOT подменять проверку локальных файлов в `reviewedArtifacts`; evidence prerequisite SHALL NOT ослаблять Git scope, review identity, parity и другие обязательные проверки.

#### Scenario: Read-only audit finds missing payload
- **GIVEN** валидный manifest, но обязательный evidence отсутствует на диске
- **WHEN** запускается `pnpm check:phase-gate`
- **THEN** audit SHALL сообщить отсутствующий путь и способ восстановления без записи и сетевых запросов
- **AND** SHALL NOT засчитать неполный набор evidence как PASS

#### Scenario: Verification hydrates verified local cache
- **GIVEN** в обычном изменяемом workspace отсутствует managed payload и есть закреплённый bundle в cache
- **WHEN** запускается `pnpm verify`
- **THEN** bootstrap SHALL проверить и восстановить набор до зависящих от него проверок
- **AND** существующий gate SHALL затем пересчитать hashes локальных `reviewedArtifacts`

#### Scenario: Remote digest cannot replace reviewed artifacts
- **GIVEN** bundle и manifest валидны, но восстановленный файл изменён локально
- **WHEN** PRE либо POST gate проверяет review
- **THEN** gate SHALL вернуть FAIL по несовпадению fingerprint
- **AND** SHALL NOT принять удалённый digest вместо фактического файла

### Requirement: Historical evidence restoration grants no phase approval

Восстановление исторических артефактов SHALL NOT менять `ACTIVE_CHANGE`, `BASE_COMMIT`, model policy, archive eligibility и разрешение следующей фазы. При отсутствии каталога внешних manifests локальный исторический режим SHALL сохранять прежние проверки без сети. При наличии каталога его некорректность SHALL блокировать gate, а не включать молчаливый fallback. Новое изменение storage SHALL пройти собственные PRE/POST и проверку восстановления в изолированном checkout; архивные reviews SHALL NOT использоваться как свежий review реализации storage.

#### Scenario: Archive restoration leaves current control unchanged
- **GIVEN** восстановлен архивный POST PASS и текущая фаза требует handoff
- **WHEN** оценивается состояние текущей фазы
- **THEN** control SHALL остаться неизменным, а новая реализация SHALL по-прежнему требовать собственного PRE

#### Scenario: Legacy checkout and malformed catalog differ
- **GIVEN** checkout без каталога внешних manifests либо checkout с повреждённым каталогом
- **WHEN** запускается evidence prerequisite
- **THEN** первый SHALL использовать прежние локальные проверки без сети
- **AND** второй SHALL завершиться ошибкой без fallback и без новой заявки PASS
