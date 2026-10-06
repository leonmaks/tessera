## Context

См. proposal.md (Why). Текущее содержимое блока — plain-text; Enter маппится на `outliner.split` (см. `packages/editor-ui/src/index.ts`: `EditorIntent.kind === "split"`). Требуется rich-документ внутри блока при сохранении constraint'ов AGENTS.md: единственный authority граф-воркера, реактивный рендер из immutable snapshot'ов, запрет raw-writes из UI/plugins.

## Goals / Non-Goals

**Goals:**
- Канонический rich-document как содержимое блока с валидацией на границе RPC.
- Семантические команды содержимого (`block.content.set`, `block.attachment.*`, структура таблиц/колонок/секций) в существующей платформе команд graph-worker.
- Клавиатурный контракт Enter/Ctrl+Enter/Shift+Enter.
- Lossey-экспорт rich→Markdown/HTML и миграция legacy plain-text.
- Граф-воркер остаётся единственным source of truth; редактор до подтверждения держит локальное view-состояние.

**Non-Goals:**
- Коллаборативное одновременное редактирование в реальном времени (отложить до sync/collab сценария).
- Полное L5/upstream Logseq parity для rich-блоков (документируемое отклонение).
- Замена структуры блоков/outliner-дерева — дерево блоков (packages/outliner) сохраняется; rich-документ живёт внутри блока.

## Decisions

### D1: TipTap 3 (+ ProseMirror) для редактирования и схемы rich-документа
**Решение:** `editor-ui` зависит от `@tiptap/core`, `@tiptap/*` extensions, поверх `prosemirror-state/view/model`.
**Рациональность:** закрывает большинство требований официальными extensions (Heading, TextStyle+FontFamily/FontSize, Highlight, Color, TextAlign, Table+columnResizing) и позволяет определить Column/Section/Attachment/ImageNodeView как кастомные узлы. Тип схемы TipTap — ProseMirror JSON — и есть канонический формат (см. D2). Альтернативы: CodeMirror 6 (отпал: текстовый буфер, не structural-редактирование); Lexical (больше custom-слоя для шрифтов/цветов/details); BlockNote (opinionated UI, MPL-2.0). Лицензия TipTap — MIT.
**Альтернативы рассмотрены:** CodeMirror 6 / Lexical / BlockNote / CKEditor 5 (GPL — отклонён по лицензии).

### D2: Канонический формат содержимого блока — ProseMirror JSON
**Решение:** единый структурный формат `doc` ProseMirror с регламентированным набором узлов: `paragraph`, `heading(level 1..6)`, `hardBreak`, `text` (+ `marks`: bold, italic, strike, foreground, background, highlight, fontSize, fontFamily), `column`/`columns(max 24)`, `table`/`tableRow`/`tableHeader`/`tableCell`, `details`/`detailsSummary`/`detailsContent` (section), и inline-атom-узлы `attachment`/`image` (хранят asset UUID + мета-ширину). Не какой-либо самописный формат — переиспользуется зревшая схема, которая уже имеет round-trip инструменты и асинхронно совпадает с моделью редактора.
**Рациональность:** Markdown-строка не выражает цвета/фоны/шрифты/колонки; самописный формат — риск; ProseMirror JSON — stable, валидируется через zod-scheme на границе (см. D3), сериализуем в Markdown/HTML lossy. Блок `block.content.document` хранит этот JSON как единственный канон; `block/content/plain` для поиска — derived-слой.
**Альтернативы рассмотрены:** Markdown + extensions (не-expressive); собственная AST-модель (двойной source of truth, дороже).

### D3: Валидация rich-document на границе RPC (zod)
**Решение:** в `graph-worker` и `editor-ui` используется общая zod-схема белка rich-документа; все команды `block.content.set` проходят runtime-валидацию до транзакции. Неизвестный узел/нетекст/инвалидная вложенность → rejected без мутации графа.
**Рациональность:** соответствует контракту AGENTS.md «Все RPC-полезные нагрузки требуют runtime-валидации» и предотвращает попадание неканонических документов в authority.

### D4: Authority остаётся за граф-воркером; локальные draft'ы — view-состояние
**Решение:** редактор монтирует TipTap как contenteditable; во время редактирования (до Ctrl+Enter / автосейва) изменение остаётся в локальном документе расширения. Подтверждение (Ctrl+Enter, blur после debounce, явная команда) сериализует документ в канонический JSON и отправляет `block.content.set`. Ответ/подписка возвращают immutable snapshot; редактор рендерит из него, никогда не следуя speculative child order.
**Транзакция (мутация) по шагу:**
1. Рендерер: локальный editing buffer (view), накопление транзакций TipTap.
2. Подтверждение: `serialize(rawBuffer) -> canonicalDoc`, проход через zod.
3. `EditorGateway.send({ kind: "content.set", block, document })` → graph-client → graph-worker.
4. Worker: валидация + проверка revision → semantic command → один `operationId` → commit (SQLite) → bump revision → snapshot.
5. Post-commit: рендерер обновляется из snapshot подписки; локальный buffer признаётся согласованным.
6. Провал (stale revision): rejected → рендерер восстанавливает buffer из авторитетного snapshot и запрашивает reload (стоп-семантика, как в `requestReload`).

### D5: Миграция legacy plain-text
**Решение:** миграция `text -> {"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":<escaped text>}]}]}`. Выполняется на запуске в `graph-worker`/`runtime-persistence` как idempotentная операция с резервной копией до применения и проверкой равенства извлечённого текста до/после. Rollback — восстановление из резерва.
**Рациональность:** читается из AGENTS.md «безопасная миграция с планом отката», stop-condition «destructive schema migration не убегает без rollback».

### D6: Парити-линия ограничивается plain-text подмножеством
**Решение:** rich-возможности — документируемое compatibility deviation от upstream Logseq (который использует CodeMirror/plain-text + Enter-split логику). Парити-корпус ограничивается plain-text подмножеством rich-документа; intrusive-parity для rich-блоков не заявляется.
**Рациональность:** требование пользователя сознательно отклоняет поведение Enter-split upstream; честно фиксируем, не заявляем парити на отличном поведении.

### D7: Один монтируемый редактор на фокус; read-only рендер для остальных
**Решение:** полноценный TipTap-инстанс монтируется только в сфокусированном блоке; остальные блоки рендерятся read-only из canonicalDoc (ленивый/виртуализированный маунт). 
**Рациональность:** производительность: hundred блоков × полный редактор дорого; снижает риск утечки памяти и dead weight для многих подписок.

## Risks / Trade-offs

- [Размер документа блока неограничен] → ограничение размера canonicalDoc при валидации (лимит узлов/байт), zod-лимит.
- [TipTap-схема и канон со временем расходятся] → версионирование схемы + миграция документов на новых версиях.
- [Вложенные таблицы/колонки в ProseMirror ограничены] → правило счёта колонок (≤24) на уровне команд, не вложенности.
- [Миграция повредит текст] → idempotenta + резерв + проверка равенства текста до/после (см. D5).
- [L5-парити rich-блоков недостижимо] → явная compatibility deviation (D6), парити-корпус limited to plain-text.

## Migration Plan

1. Выпуск `block.content.document` + zod-валидация.
2. Запуск мигранта plain-text→rich-doc (idempotent + backup) в graph-worker/runtime-persistence.
3. Добавление write-команд и чтения canonicalDoc через существующий EditorGateway/command resolver.
4. Contenteditable-слой поддерживает и старые рабочие сценарии (split/merge/indent/delete) через явные структурные команды.
5. Экспорт/импорт: lossy path с флагом потери информации.
6. Промежуточный rollback: восстановление из backup-резерва до применения НОВОГО чтения.