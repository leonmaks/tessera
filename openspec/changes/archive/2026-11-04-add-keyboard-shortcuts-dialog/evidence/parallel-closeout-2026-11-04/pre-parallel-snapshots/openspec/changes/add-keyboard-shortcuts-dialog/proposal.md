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

## Operator-authorized parallel context — 2026-11-04
The operator explicitly says to work in parallel, limit this context to existing features, and leave the new rich-editor-section feature to parallel implementation. This supersedes the earlier requirement to wait for or freeze that foreign draft. Current closeout owns add-keyboard-shortcuts-dialog only; rich-editor-section-01 planning files may evolve under their owner and are not implemented, reviewed, approved or archived here. Admit only openspec/changes/rich-editor-section-01/** as external process scope for ownership accounting, never as this change implementation scope. Existing production/test files stay live-hash frozen against successful acceptance; any drift in shared code is a hard stop, not approval of future work. No gate code, source, tests, baseline, seeds or tolerances change.

Strict acceptance scope is all26 existing main specifications plus the four pre-existing active changes (add-keyboard-shortcuts-dialog, add-individual-block-folding, add-sberos-portable-desktop, restore-parser-oracle). Execute openspec validate --specs --strict and validate each of those four changes --strict. The new feature is excluded by the explicit operator scope, not relabelled PASS. Its historical global validation and scope failures remain preserved. Existing pnpm verify706, parity42, browser84, BDD2/6 and desktop evidence remains valid only while all accepted source/test hashes match. Fresh bounded PRE and actual phase:pre followed by fresh POST/phase:post are mandatory for this administrative context repair. No new production edits. Archive only help after PASS; leave parallel files untouched and do not activate or close the parallel feature.
