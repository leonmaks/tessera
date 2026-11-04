## Why
Сочетания Tessera уже зависят от экрана, блока, редактора и отдельных контролов, но общего доступного справочника нет. Пользователю нужен пункт в верхнем меню и читаемый каталог, похожий на Keyboard Shortcuts VS Code.

## What Changes
- Под «Настройки» в меню «Ещё» добавить «Сочетания клавиш».
- Перемещаемое окно в стиле Tessera: поиск по команде/клавишам/условию, таблица команд, фильтр текущего контекста и полного каталога, число результатов, закрытие и клавиатурная доступность.
- Описать фактически подключённые глобальные, блочные, редакторские, табличные/списковые и локальные команды; прежние заменённые сочетания не выдавать за действующие.
- Открытие/поиск/перемещение не изменяют заметки, черновик или граф; при закрытии восстанавливается прежнее место редактирования.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `editor-ui`: контекстный справочник сочетаний клавиш.

## Impact
Phase07 UI only, operator-selected VS Code presentation reference: https://code.visualstudio.com/docs/configure/keybindings (searchable commands, keys, when conditions). Existing pinned Logseq keyboard/editor parity remains unchanged; this new operator UI has no claimed upstream equivalent. No dependencies, database/schema/RPC/storage changes, migration, remapping or new global opening shortcut. Rollback removes only this view. Preserve all inherited changes through immutable baselines and fresh PRE/POST; normal app/profile is not restarted.

## Operator decision — 2026-11-04
The operator explicitly selects a non-empty journal day as the Settings no-graph-mutation test precondition. Preserve existing empty-day deletion. Complete current acceptance and independent POST, then sync/archive this change; no commit or next phase. This supersedes only earlier no-archive closure instructions.
