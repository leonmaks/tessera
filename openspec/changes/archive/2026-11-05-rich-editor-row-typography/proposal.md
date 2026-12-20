# Proposal

## Why

Пользователь не может увидеть или изменить шрифт/размер в позиции курсора. В указанном блоке журнала2026-10-14 нет сохранённых font attrs/marks, но Chromium рисует курсор17px на тексте и24px между двумя hardBreak при одинаковых Inter14px: служебный ProseMirror separator создаёт иной caret box. Настройки должны позволять проверить реальное форматирование, а исправление — устранить ложный визуальный скачок.

## What Changes

- `rich-editor-section-16`: поля «Шрифт» и «Размер шрифта» в существующем верхнем Меню редактирования, синхронизация с текущей логической строкой/выделением и применение только к ней.
- Встроенный Inter остаётся default14px. Переносимые явные варианты: Inter, serif, monospace; сохранённые иные безопасные семьи отображаются как текущие без сетевой загрузки.
- Числовой размер1…512 целых CSS px, подтверждение Enter/валидный blur, Escape отменяет ввод. Стиль Hn остаётся семантически независимым от вручную выбранного размера.
- Совместимое сохранение явного размера через additive `style.fontSizeOverride`, не меняя существующее значение heading `style.fontSize` и его level contract. Индивидуальные summary получают узкий optional typography style.
- Безопасное сохранение/отображение существующих canonical fontFamily/fontSize marks; изменение одного свойства строки нормализует только соответствующее font mark, сохраняя остальное.
- Целевой CSS fix для separator между соседними BR: сохранить служебный DOM, убрать его собственный layout box; интервалы24.5px и canonical hardBreak остаются.

## Capabilities

### New Capabilities

Нет.

### Modified Capabilities

- `editor-ui`: typography controls, per-row independent formatting, stable empty-line caret and additive codec boundary.

## Impact

Candidate-only Tessera UX extension, не заявление native Logseq typography parity. Worker/commands/RPC/SQL/parser остаются read-only. Existing pinned native save/undo fixture — oracle для неизменных UUID/tree/order/atomicity; прежний parity corpus не меняется. Точное разрешение previous-phase codec repair — D3; миграции/backfill/schema-version changes нет. UI rollback сохраняет additive codec; полный откат бинарника требует прежнего backup, не удаления attrs. Новых dependencies/assets/remote fonts нет. Профиль и граф пользователя не меняются для тестов; read-only target observation подтверждена revision270.
