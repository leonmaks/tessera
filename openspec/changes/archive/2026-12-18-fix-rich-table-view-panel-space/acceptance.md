# Acceptance

Это критерии будущего исправления, не GREEN. На текущем production подтверждён дефект:149 samples/2600ms, panel320→76px, body258→16px. Диагностический запуск не изменил graph/history snapshot; исходный log неуспешного harness запуска сохранён отдельно.

| Проверка | Критерий |
| --- | --- |
| Высота во времени |≥150 rAF и≥2500ms; при неизменном контенте/окне panel height±1CSS px; meaningful body≥120CSS px при достаточном месте; sort/filter/10conditions/error |
| Место сверху есть | S=0, panel bottom за8CSS px до таблицы, no reflow/scroll shift±1CSS px; разрешено перекрытие предыдущих блоков/header/menu |
| Места сверху нет | S строго по недостающей высоте; form above/table below; нет side/below/modal fallback; повторные измерения не меняют S без изменения inputs |
| Закрытие | no-user-scroll: исходные table/block rectangles и offsets±1CSS px; manual-scroll: текущая валидная anchor/новая каретка сохранены; no accumulation после20 циклов |
| Window/pane | Vertical V — полный VisualViewport; горизонталь — своя pane/window; hidden/collapsed owner не получает orphan controls |
| Малое окно |190px и keyboard-area simulation: последовательный доступ к форме и таблице через временную scroll workspace; нет рекурсивного схлопывания/скрытой focus ловушки |
| Контент | canonical JSON/Markdown/HTML/full-visible clipboard содержат только данные; no graph command/revision/history для open/resize/close/space |
| Native editor | editor/table DOM identity прежняя; selection/IME/typing preserved; delete/replacement/stale action не затрагивает чужой owner |
| Pins | wrapper internal width/height/scrollTop/Left/cell widths unchanged by presentation; request flags preserved; saved sort/Undo прежние |
| Cleanup | close/Escape/outside/return/newcell/switch/route/unmount/collapse/foreign replacement снимают S и resources |

Матрица: page/journal-basic/owned-event, reader/editor,360/1280px, zoom0.5/1/2, viewport900 и190; Basic automatic/fixed/full применяются там, где реально доступны (journal); 1x1empty/3x3/20x3/100x50, headers none/top/left/both,0/1/10conditions, all-hidden, unsupported, local root changes/foreign replacement. Две таблицы/блоки и две реальные controller panes; недоступный второй sidebar приложения не выдавать за протестированный. Keyboard/touch target44 и native-popup Escape; VisualViewport simulation не называть реальной OS-клавиатурой.

Старые identities frozen до RED. Прежние no-reflow/side/modal expectations обновляются только через explicit product decision + exact PRE-reviewed diffs; graph/history/selection/copy/stale assertions и fixture/budgets не ослабляются. New BDD TVH01–12 plus retained TVP/RBT/RTS проходят целиком без selected skips/flaky/retries. Для адаптаций использовать отдельные сценарии S0 и S>0 с проверкой точного смещения, а не удалять проверку геометрии.

Performance unchanged: sort100x50 max local paint≤300ms; view100x20 p95≤150ms; pinned scroll p95≤50ms/drift≤2CSS px; stage1 mount≤1500ms/native-input p95≤100ms/paste20x10≤1000ms. Прежние fixture hashes/seeds,20 warmups/100 measurements и raw format сохраняются: sort/view массивы120; stage1 пишет100 measured после20 warmups. Trace-off только3 performance invocations; worker ACK отдельно.

Exit: separate handoff→fresh PRE→actual PRE→BDD/RED/GREEN→full focused/retained/browser/desktop/BDD/performance/parity/verify→fail-closed scope+strict OpenSpec+Verify→fresh POST→actual POST→sync/archive/fresh closure→HANDOFF_REQUIRED/NEXT=false. Замороженный upstream native graph oracle не меняется, новая геометрия candidate-only. Старый архив read-only. Численный CX без пользовательского исследования не заявляется; usability-critical P0 — пригодная стабильная форма и видимая таблица.
