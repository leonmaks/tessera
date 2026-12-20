# Proposal

## Why
rich-editor-section-18: пользователь требует такой же последовательной навигации через пустые строки и постоянства типографики внутри обычных и вложенных секций. Текущая совместимость сознательно делает вложенный details атомарным read-only fallback. Пользователь явно утвердил расширение: редактировать уже сохранённые вложенные секции.

## What Changes
- Разрешить редактирование безопасной рекурсивной формы details(summary,content), где body содержит paragraph, heading либо такую же безопасную details. Необычная/opaque форма на любом уровне сохраняется целиком read-only без потери данных.
- Подтвердить реальными стрелками каждую пустую hard-break строку вверх/вниз внутри обычных/Heading заголовков и body на глубинах1,2,3; измерять нарисованный нативный курсор и эффективные Font/Size на каждом шаге при равной типографике, включая custom/zoom.
- Независимость стилей/раскрытия, ввод в достигнутую строку, сохранение/reload/restart/undo, semantic graph authority сохраняются.

## Capabilities
### New Capabilities
Нет.
### Modified Capabilities
- editor-ui: расширение безопасного редактирования сохранённых секций на вложенность и явная проверка навигации/типографики внутри неё.

## Impact
Production scope: три файла — packages/editor-ui/src/rich-section-extension.ts, packages/domain/src/rich-document.ts и apps/web/src/style.css: рекурсивная безопасная форма, editor body и добавочная рекурсивная canonical validation. Существующий nativeEmptyRowNavigation остаётся неизменной зависимостью. apps/web/src/style.css получает узкий дополнительный selector для первого служебного IMG перед начальным BR; доменные данные не меняются. Создание новых вложенных секций и изменение paste-политики не входят в запрос. Совместимость: продуктовый renderer rich-editor deviation, не равенство native Logseq keyboard. Паритет: существующий неизменённый pinned native graph oracle и собственный nested canonical corpus + candidate semantic save/undo/navigation, без утверждения native nested UI parity. Протокол, формат старых документов, worker, DB и зависимости не меняются; canonical validation добавочно принимает nested details, миграция не нужна. Rollback возвращает read-only fallback без изменения сохранённых данных.


Acceptance repair: first UI30pass3fail preserved (one shared trace-output ENOENT, two actual leading caret mismatches). RCA experiments prove first-child service IMG is outside old br+img rule. New CSS probe on8title/body/ordinary/H2/default/custom combinations produces equal caret height with identical row height and canonical snapshots. No experimental CSS/glyph/line-height changes enter production; only first-separator display:contents. Use distinct explicit Playwright output folders; do not change timeout, seed, expected positions or1px tolerance. Fresh repair PRE and actual gate required before CSS edit.
