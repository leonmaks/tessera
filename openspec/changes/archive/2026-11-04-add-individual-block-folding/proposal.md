# Proposal

## Why

Большие rich-блоки занимают много места и мешают просматривать страницу. Нужен компактный однострочный просмотр содержимого отдельного блока с быстрым раскрытием, независимый от уже существующего управления деревом.

## What Changes

- Сворачивать только собственное содержимое выбранного блока; дочерние строки сохраняют видимость и индивидуальные состояния. Это окончательная корректировка продукта от 2026-10-12, заменяющая прежнее предложение скрывать вложенную ветку.
- Короткий однострочный блок отображать без новой кнопки, в том числе если у него есть дети. Существующий левый шеврон дерева остаётся отдельным контролом.
- Для длинного единственного текстового ряда показывать справа `arrow-right`; при раскрытии переносить весь текст в доступной ширине. Для нескольких логических рядов показывать `chevron-down`, при раскрытии — `chevron-up` для возврата к превью.
- Сохранять форматирование первого ряда в превью. Полное содержимое и rich-документ не изменять при переключении.
- При активации редактирования автоматически показывать всё содержимое; после окончания прохода возвращать индивидуальную настройку просмотра. По умолчанию новые и ранее не настроенные блоки развёрнуты.
- Хранить предпочтение по UUID как локальное состояние интерфейса отдельно от tree-collapse и fullscreen. Обеспечить работу кнопки с клавиатуры и команду `Ctrl+Shift+Space` только вне редактирования.
- Явно уточнить требования к форматированию и геометрии: полная высота обязательна в полном просмотре и редактировании; намеренное компактное превью занимает один ряд, а следующие строки дерева располагаются ниже него.

## Capabilities

### New Capabilities

Нет: поведение относится к существующему редактору.

### Modified Capabilities

- `editor-ui`: индивидуальный компактный просмотр rich-содержимого, независимость от дерева, локальное сохранение, раскрытие в редактировании, доступные контролы и геометрия двух представлений.

## Impact

Целевые участки: `apps/web/src/main.tsx` (`RichBlock`, локальное состояние и сессия), `apps/web/src/rich-readonly-view.tsx`, `apps/web/src/style.css`, `apps/web/src/session.ts`, небольшие новые helpers/components в `apps/web/src`, BDD/unit/property/Playwright проверки. `treeUnder`, структурные команды, авторитетный graph worker, протоколы и rich-codec не меняются. Массовое сворачивание страницы, сворачивание дерева и redesign оболочки исключены.

Совместимость: затронут L5 (редактор/UI); собственное содержимое сворачивается как явно выбранное расширение продукта `TESSERA-INDIVIDUAL-BLOCK-FOLDING`. Существующее отклонение `TESSERA-LOCAL-COLLAPSE` для дерева сохраняется. Базовый Logseq закреплён на `be800f171172c259d4dd942346e4d247a0783738`. Его outliner-тест подтверждает запись `:block/collapsed?` в граф, но не подтверждает предлагаемый компактный rich-просмотр. Исполняемый upstream browser adapter отсутствует; текущая editor parity fixture является test double с `compatible: false`. Новые candidate-сценарии и регрессии не дают основания объявлять L5 upstream parity; ограничения и новые fixtures должны быть записаны в ledger при реализации.

Миграция SQLite, rich-документов и RPC не нужна. Локальную сессию версии 1 расширить необязательным массивом UUID для свёрнутого содержимого: старые сессии означают «всё развёрнуто», существующее `collapsed` продолжает обозначать только дерево. Откат UI игнорирует новое поле и не меняет сохранённое содержимое.

Это планирование, не запуск новой фазы. Текущим активным change остаётся `update-compatible-dependencies`; его незавершённые изменения и `CURRENT_PHASE.md` не входят в эту работу. Реализация данного change требует отдельного handoff, актуального phase-control и свежего PRE PASS.

## Historical reconciliation and archive — 2026-11-04

Operator request: reconcile this stale root plan with the completed integration, close confirmed outcomes and archive the old change; leave rich-editor-section to the parallel chat. All16 outcomes are evidenced by the original add-individual-block-folding worktree lifecycle retained under archive/2026-11-04-integrate-individual-block-folding/evidence/source-change and primary integration qualification. Do not claim new execution, primary activation of this old plan, or live replay of historical source hashes. Source19/19 and integration8/8 tasks, fresh PRE/POST and actual phase gates are preserved as historical evidence.

This is administrative reconciliation only: no production/test/graph/dependency/schema/baseline/control edits, no new phase, no unrelated feature review, no commit. Keep the old delta unchanged as historical planning. All37original scenario names and ten requirement names are in the integrated main-spec superset; supported persisted formatting and later explicit journal decisions prevail. Do not resync obsolete delta wording or roll back current interface contracts. Preserve original root artifacts, task-to-evidence mapping, retained-log hashes, current-main no-sync assessment and fresh independent administrative PRE/POST/archive checks before moving only this old change. Existing phase control remains untouched.
