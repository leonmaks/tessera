# Design

## Context

Мотивация и границы — в proposal.md. Поведение воспроизведено на неизменённом production в изолированном графе/реальном Edge:149 измерений за2,6с; высота панели320→76px, body258→16px, `body.scrollHeight` остаётся317px. Граф не изменился. Данные и screenshot: evidence/height-observation.json и height-after.png. Первый диагностический запуск прервался из-за Node/tsx `__name` внутри browser evaluate; это ошибка скрипта, не RED приложения, лог сохранён. Второй запуск использует raw browser expression и успешно наблюдает дефект.

Причина: `measure()` передаёт в placement `form.scrollHeight`, потом возвращённый размер назначается тому же border-box контейнеру. При высоте320 измеряется318; следующее назначение318 даёт316. ResizeObserver продолжает цикл до минимального размера шапки/футера. Текущий screenshot/E2E открытия не проверял временную устойчивость размеров, поэтому прежняя приёмка пропустила дефект. CSS-анимация уменьшения не нужна для его воспроизведения.

Прежние spec-решения pane-only clipping, запрет временного пространства и side/below/separate fallback прямо противоречат уточнению пользователя от2026-11-15. В delta они изменяются явно. Старый архив и его результаты остаются историческими, а не переписываются под новое решение.

## Goals / Non-Goals

**Goals:** стабильная пригодная для работы форма; доступ ко всей вертикальной площади окна приложения; видимая таблица под формой; обратимое временное место перед таблицей; отсутствие потери фокуса, ввода и graph/history мутаций от presentation.

**Non-Goals:** изменения данных/формата таблиц, сортировки/фильтров, worker/RPC/БД, persistent preference envelope, разметки экспорта, пользовательских предпочтительных размеров блока, upstream oracle. Вне задачи перерисовка системного заголовка окна или browser chrome — HTML-панель использует видимый client viewport приложения.

## Decisions

### 1. Независимый естественный размер формы

Измерять естественную высоту содержимого body отдельно от его выделенной scroll-высоты, плюс независимые шапку, футер, padding и border. Нельзя использовать `scrollHeight` уже ограниченного внешнего form как вход для назначения его же высоты. Не решать дефект таймером, debounce, отключением observer, animation или фиксированной высотой для единственной fixture.

При неизменных данных/разделе/ширине/viewport рассчитанная высота должна быть неподвижной:150 последовательных rAF и не менее2500ms, допуск1CSS px на округление. На viewport1280×900 полезная область body не меньше120CSS px, когда естественный контент этого требует. Для короткого контента не добавлять искусственные120px. Смена раздела, error, количество условий, ширина и software-keyboard viewport могут менять естественный размер; после этого новая геометрия также сходится без убывания по кадрам. Внутренняя прокрутка применяется к содержимому, реально превышающему доступную высоту.

### 2. Две разные геометрические области

`V` — VisualViewport окна приложения с CSS-zoom нормализацией, включая зоны заголовка и меню приложения. Это вертикальная область размещения формы. Не вычитать высоту topbar, не пересекать вертикаль формы с main/panel/block clipping. Presentation overlay host должен позволять отрисовку над application header/menu; global portal не меняет table owner. Горизонтальная полоса остаётся полосой своей pane, пересечённой с V: не заходить в соседнюю pane/за горизонтальный край окна; на узкой полосе поля переносятся.

`O` — видимость реальной таблицы в своей области, учитывающая clipping, Basic disclosure, локальный scroll и вложенных родителей. Она нужна для trigger, смены/утраты цели и cleanup. Расширение V не должно создавать управляющие элементы у свёрнутой/уже недоступной таблицы. Системный browser/Electron title bar вне client viewport недоступен для перекрытия.

### 3. Сначала полная форма над таблицей, затем временное место

Отступы `g=8CSS px`. Для нормального viewport резерв контекста `R` — видимые шапка/первая строка данных, когда они помещаются; минимум44CSS px таблицы. Высота `H` ограничивается естественным содержимым и площадью V с сохранением R. Устаревший произвольный предел360px не должен обрезать форму, если окно позволяет большую высоту.

Пусть `T0.top` — положение таблицы **без собственного уже добавленного** пространства, `A=T0.top-(V.top+g)-g`. Если `A>=H`, место `S=0`: панель расположена за8px до таблицы и перекрывает предыдущий текст, блоки, заголовок и меню, когда они лежат под ней. Если `A<H`, временное место перед целевой таблицей `S=H-A` делает панель полностью видимой выше таблицы. После применения `T.top=T0.top+S`, `P.top=T.top-H-g`. При полном отсутствии места панель занимает верх окна, таблица оказывается под ней.

Важное условие устойчивости: вычислять T0, исключая ранее применённый S. Нельзя измерять сдвинутую таблицу как новую исходную и чередовать0/S. Все координаты и размеры в одном CSS пространстве. Margin/border/scrollbar не должны рекурсивно менять размер. При scroll длинной таблицы сохранять H; нижний предел перемещает панель целиком, а не сжимает её. Когда реальная целевая таблица/рабочая область ушла из видимости, закрыть панель и убрать S.

Если верх длинной таблицы уже выше окна, anchor — текущая видимая граница её host в O, рассчитанная без собственного S. Не компенсировать дополнительным spacer высоту давно прокрученных строк и не возвращать пользователя к началу таблицы: сохранить текущие видимые строки/каретку под формой. Шапку и первую строку данных сохранять одновременно только когда они входят в текущий контекст; в глубокой прокрутке сохраняются текущие строки. TVH08 включает открытие на уже прокрученной длинной таблице.

### 4. Presentation-only пространство с точным owner и cleanup

S принадлежит `(pane, block UUID, table root index, session identity)` и времени открытия. Путь должен сохранять ProseMirror/table DOM identity и не создавать paragraph/table attrs в canonical document. Для native editor использовать штатную presentation decoration/NodeView интеграцию; для reader — presentation wrapper/style. Не вставлять произвольный DOM в contenteditable: MutationObserver редактора может превратить это в пользовательское изменение. Не заменять native DOM таблицы и не размонтировать редактор.

Возможная реализация — отдельный ephemeral layout adapter/map, который reader и table NodeView/decoration используют для внешнего отступа перед wrapper. Это не `store.set()` личных настроек и не обновление graph snapshot. Расширение renderer adapter допустимо только как optional presentation input; точные package exports/пути согласовать в handoff/PRE. Обходы через raw DOM attributes, попадающие в parser/export, запрещены.

Handoff implementation choice (2026-12-18): использовать принадлежащий controller эфемерный stylesheet в portal. Правило выбирает ровно table wrapper по block UUID/root index (reader data index; native direct-child index сверяется с nodeDOM). Внешний margin создаёт S без изменения DOM attributes/contenteditable или native state. Из того же stylesheet при необходимости добавляется S к фиксированной Basic viewport height, сохраняя исходный режим и внутренние размеры таблицы. Снятие stylesheet восстанавливает исходные CSS. Actual applied S читается из computed custom property, поэтому расчёт baseline не предполагает, что React уже применил ожидаемый state. Это конкретизация разрешённого presentation-wrapper/style пути; вводить store/persistence или менять package exports не требуется. На невалидном/неоднозначном selector-target связь закрывается, правило к другой таблице не применяется.

S удаляется при кнопке закрытия, Escape, внешнем клике, явном возврате/переходе в другую ячейку, переключении таблицы, смене route, unmount, скрытии/collapse или foreign/ambiguous replacement. Избежать потери IME и фокуса. При переключении сначала снять место прежнего owner, затем измерить нового; две panes независимы. Вершина блока/предпочтительный automatic/fixed/full mode не сохраняются с новым размером: временная высота области, необходимая для таблицы, действует лишь во время панели и полностью обратима.

### 5. Scroll и закрытие

Browser scroll anchoring не должен компенсировать введённый S так, чтобы таблица снова оказалась под панелью. Запоминать только UI-owned вертикальные корректировки. Без пользовательской прокрутки после закрытия исходные позиции/scroll offsets восстанавливаются с допуском1CSS px. Если пользователь сам прокручивал, удалять S с сохранением текущего валидного контекста; не возвращать устаревший scrollTop начала сессии. Внутренние scrollTop/Left таблицы и размеры pinned viewport не меняются из-за S. Новый клик в ячейку сохраняет новую каретку. Focus restoration — после снятия presentation space, preventScroll, без лишнего graph settle.

### 6. Физически малое окно

Если в V нельзя одновременно разместить минимально полезную форму и контекст таблицы (например190px высоты), не уменьшать body до одной строки и не перекрывать таблицу автоматическим modal. Использовать временную вертикальную рабочую область «панель, затем таблица», достижимую обычной вертикальной прокруткой. Одновременная полная видимость физически не обещается: обе части доступны последовательно, высота формы не деградирует по кадрам, закрытие/Escape доступны. Это ограниченный responsive fallback; при обычной высоте обе части видны одновременно. Видимость workspace в этом режиме отличать от видимости только table rect, иначе панель закроется до возможности прокрутить к таблице.

### 7. Authority, команды и последовательность

Направление зависимостей остаётся apps → editor-ui/graph-client → существующие semantic services → worker. Ни UI layout adapter, ни portal не становятся graph authority. Open → measure natural size → compute V/O/H/S → apply presentation → focus; close → cleanup S/listeners/observers → restore valid focus/context. Эти действия не отправляют domain commands, не создают operationId/revision/history и не инициализируют новые persisted preferences.

Применение сортировки остаётся прежним: проверить owner/session → await существующего prepare/save → повторно проверить owner/session/doc → native whole-row sort → существующий semantic save/Undo path. При stale/error оставить данные и recoverable draft по старому контракту. Presentation space удаляется при утрате цели независимо от успешности domain операции; invalidated callback не изменяет ни новый S, ни view другой таблицы.

### 8. Регрессии и явная замена противоречащих expectations

Не удалять прежние no-graph/history, selection, copy, stale, IME, keyboard, pins assertions. Прежнее «во всех случаях table y/block height неизменны» теперь верно только при S=0; для S>0 новый тест проверяет **точный** ожидаемый сдвиг, отсутствие изменений ширины/внутреннего viewport, восстановление после закрытия и чистоту canonical document. Side/below/separate geometry expectations заменяются явными above/reserve/workspace scenarios. Каждая такая адаптация — именованный diff, frozen original, decision mapping и независимый PRE, а не массовое ослабление assertions.

## Risks / Trade-offs

- [Измерение естественной высоты повторяет constrained box] → независимые box metrics, source-level RCA плюс150-frame real-browser regression; проверки после смены раздела/error/10 conditions.
- [Петля S=0/S и ResizeObserver churn] → baseline T0 без собственного S, convergence property и frame sampling.
- [Scroll anchoring съедает созданное пространство] → явное управление UI-owned correction; независимые тесты без/с ручным scroll.
- [Reader/editor сериализует spacer или ломается native selection] → штатные decorations/presentation wrappers; canonical JSON/HTML/Markdown/clipboard equality и semantic-command spy0.
- [Fixed/full Basic block режет сдвинутую таблицу] → временная view-only рабочая высота/overflow, original preferred mode восстановлен; source selection и native editor DOM identity обязательны.
- [Регрессии на других таблицах/чужих changes] → новый dirty inventory/точный allowlist/frozen originals при handoff; все файлы предыдущих архивов read-only.
- [Производительность] → сохранить прежние300ms/150ms/50ms и stage1 budgets, samples/seeds. Предыдущий max sort299,6ms имеет малый запас; зелёный результат не заменяет проверку нового freeze.

## Migration Plan

Сейчас только planning/диагностика. Следующий этап реализации требует отдельного handoff, fresh read-only PRE и actual phase:pre. Затем BDD/RED → минимальная реализация → focused/regressions/performance/parity/verify → independent POST/machine POST → sync/archive/fresh closure. При rollback renderer обязан убрать S и listeners; миграции БД, RPC, предпочтений или документов отсутствуют. Архив `relocate-rich-table-view-controls` не редактируется. CURRENT_PHASE остаётся HANDOFF_REQUIRED до отдельного reviewed checkpoint.
