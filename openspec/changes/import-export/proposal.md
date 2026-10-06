# Import / Export (Phase 08)

## Why

Фаза 07 закрыла React-редактор. Оставшаяся часть roadmap (фаза 08) превращает семантический parser в переносимый формат графа и обратно: детерминированный импорт/экспорт Markdown/Org с явной защитой ресурсов, не смешивая это с файловым или UI-авторитетом. В `packages/import-export` уже есть **базовая** реализация (`createImportExport` с лимитами chars/depth, извлечением asset-ссылок, `importMarkdown`/`importOrg`/`exportMarkdown`). Эта фаза приводит её к полному соответствию контракту `import-export` в main specs: полный семантический round-trip, портируемые asset-метаданные, детерминированные лимиты и bounded-обработка глубокого/большого ввода — с BDD/property/parity-покрытием.

## What Changes

- Довести `packages/import-export` до полного контракта `import-export` (main spec): семантический импорт иерархии, ссылок, тегов, свойств, задач и поддерживаемых ресурсов; Logseq-совместимый экспорт; семантический round-trip экспорт→импорт без потери нормализованного графа.
- Добавить явную границу метаданных/контента ресурсов со стабильными asset-ссылками (без переноса байтов в inline-текст графа).
- Обеспечить bounded-depth/input обработку с детерминированным отказом и отчётом.
- Закрыть round-trip BDD, property-инварианты и parity-корпус против upstream-снимков (differential), где окружение это позволяет.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Контракт полной фазы 08 уже зафиксирован в main spec `openspec/specs/import-export/spec.md` (6 требований: семантический импорт, Logseq-совместимый экспорт, семантический round-trip, bounded-ввод, port-метаданные ресурсов, детерминированные лимиты). Это implementation-only change (`skip_specs: true`); любые новые зазоры контракта будут подняты отдельным OpenSpec-обновлением до правок кода.

## Impact

- Трогает `@tessera-ts/import-export` и его тесты (unit/property/BDD/parity). Не производит прямых записей в граф: пакет строит неизменяемые переносимые документы и не является источником raw-facts.
- Схемы графа не мигрируются; чистое конвертационное API может откатываться независимо.
- Исходная база: существующая реализация `packages/import-export/src/index.ts`. Baseline фазы заморожен на `6e3defbf071b62cd2ac0925c1756889209ebc8c3` (HEAD после архива фазы 07).
- Upstream-выполнение: где доступно — pinned upstream снимки/дифференциальные оракулы; где недоступно (env-блокеры babashka/Java-TLS) — честное test-double происхождение, не релейбл как upstream-исполнение.