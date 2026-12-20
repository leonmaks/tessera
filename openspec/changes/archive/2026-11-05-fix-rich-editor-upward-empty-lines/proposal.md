# Proposal

## Why

rich-editor-section-17: ArrowUp из первой визуальной строки после нескольких hardBreak пропускает пустые строки. Проверка обычного графа журнала2026-10-14 подтверждает Inter14px и неизменную revision274, но навигация перескакивает run пустых строк; в некоторых позициях ArrowDown тоже перескакивает.

## What Changes

- Внутри поддерживаемого rich paragraph/heading/section title с последовательными hardBreak обычные вертикальные стрелки проходят каждую пустую строку в обоих направлениях.
- Узкий high-priority DOM-event guard позволяет стандартному браузерному перемещению отработать без ProseMirror skip-ignored-node keydown, не отменяя native default и не создавая своей модели координат/курсора. Границы visual textblock и неподдерживаемые контексты сохраняют прежний keymap.
- Font/size/caret-height correction16 остаётся без изменений. Перемещение само по себе не меняет документ, граф, историю и форматирование; ввод на выбранной пустой строке сохраняется обычной semantic queue.

## Capabilities

### New Capabilities
Нет.

### Modified Capabilities
- editor-ui: симметричная вертикальная навигация через пустые hard-break строки при неизменной typography и authority.

## Impact

Production только новый editor-ui navigation extension и его регистрация в rich-block-editor. Ни CSS, ни codec/worker/SQLite/RPC/dependencies не меняются. Это исправление renderer-native rich-editor deviation, не утверждение о равенстве нативному Logseq UI. Паритет: реально исполненный pinned native worker snapshot/undo oracle на собственном multiline corpus плюс фактический candidate browser navigation/no-mutation snapshot; отдельное native-browser reference сравнивает остановки на пустых строках. Existing native adapter/compiled artifact проверяются по SHA и не редактируются. Persistence migration/version/backfill отсутствуют; rollback удаляет только регистрацию/extension, данные прежние.
