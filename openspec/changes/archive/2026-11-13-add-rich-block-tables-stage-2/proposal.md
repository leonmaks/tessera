# Proposal

## Why

Первый этап дал редактируемые rich-таблицы внутри одного блока. Для сравнений и рабочих списков теперь нужны сохранённая сортировка и удобный личный вид: фильтры, скрытие данных и закреплённые шапки, сохраняющие доступность и целостность документа.

## What Changes

- Стабильная сортировка целых строк по одному выбранному столбцу, вверх/вниз, с явным режимом «Текст / Число / Дата ISO». Сохраняется новый порядок документа, одна операция Undo отделена от предшествующего ввода. Пользователь выбрал это поведение в чате 2026-11-13.
- Фильтры строк по тексту, пустоте, числам и датам; несколько условий объединяются AND. Нулевой результат объясняется и отменяется доступным действием.
- Скрытие/показ отдельных строк и столбцов, индикаторы количества скрытого, «Показать всё» и отдельное «Сбросить вид».
- Независимое закрепление существующей первой строки-шапки и первого столбца-шапки в читателе и редакторе; корректный матричный угол, keyboard focus и локальная прокрутка.
- Фильтры, скрытие и закрепление — личные настройки данного устройства, без graph transactions и синхронизации; это второй явный выбор пользователя 2026-11-13. При потере привязки настройки безопасно сбрасываются с объяснением.
- Приоритет: P0 сохранность/Undo и восстановление видимости; P1 сортировка, фильтры, скрытие столбцов, закрепление верхней шапки; P2 ручное скрытие строк и закрепление слева. Все входят в exit этого change, P2 не является разрешением пропуска.
- Горизонтальная сортировка/перестановка столбцов по строке, multisort, формулы, новые объединения, DnD, вложенные таблицы и секции вне объёма этапа.

## Capabilities

### New Capabilities

Нет: расширяются существующие capability contracts.

### Modified Capabilities

- `editor-ui`: сортировка документа, личное представление, безопасное редактирование скрытых/отфильтрованных таблиц, закрепление и доступность.
- `import-export`: полный экспорт/обычное копирование сохраняют также скрытые и отфильтрованные данные; отдельное копирование видимой области имеет явную маркировку и проверки.

## Impact

- Phase07 UI extension `TESSERA-RICH-TABLES-STAGE-2` поверх завершённого первого этапа; узкие зависимости Phase14 codec/selection и Phase08 interchange должны войти в отдельный handoff/PRE. Это DB-graph Tessera product decision, не обещание native Logseq table UI parity.
- Сохраняется `apps -> graph-client -> domain services -> graph-worker -> adapters`. Сортировка использует существующий semantic content save/settle; renderer-local preferences не содержат второго документа или графа. Новых RPC, DB schema, persisted node IDs и зависимостей не планируется.
- `schema:1` и лимиты 100×50/5000, projection 200000 и clipboard 1000000/100 уровней сохраняются. Личный local-storage namespace версионируется; ошибка/откат настроек раскрывает полный документ. Откат бинарника сохраняет обычный отсортированный документ, локальный вид может сброситься. Старый бинарник до исправления empty-table settlement из этапа1 остаётся небезопасным для пустых таблиц; сохранить штатный backup перед таким откатом.
- Источник поведения: текущие source/tests и archived stage1; upstream pin `be800f171172c259d4dd942346e4d247a0783738` не меняется. Нужны candidate-only fixtures сортировки/видов и настоящий pinned native graph regression по identity/tree/order/references/Undo. Нет основания заменять недоступный обязательный oracle test double или выдавать UI candidate за upstream.
- Только planning artifacts в этом change. Production, tests, main specs, baseline, архив этапа1 и `CURRENT_PHASE.md` сейчас не изменяются. Прежде реализации обязательны новый handoff, свежий независимый PRE с честной распознаваемой моделью и actual `pnpm phase:pre`. Следующий этап остаётся отключённым.

## Responsive clarification from executable geometry evidence

At360px and200%zoom the observed usable table viewport is39CSSpx while the existing left header is60CSSpx. To fulfill visible-focus acceptance, retain the user's left-pin choice but temporarily suspend its sticky effect whenever the usable viewport cannot fit that header plus24CSSpx for another visible column. Top pinning remains independent when height permits; the viewport remains stable, an accessible reason is shown and widening restores left pinning automatically. No graph/persisted schema, scope path, frozen budget or requested feature changes. See evidence/width-fallback-amendment.md; supplemental fresh PRE precedes this implementation.
