## Why

Operator request (verbatim, 2026-10-10): «Сделай левый сайдбар ресайзабл. при наведении мышкой на
правую границу сайдбара, делай её толстой и подсвечивай ярким цветом (реши сам каким) - меняй и
убирай толщину и подсветку плавно с задержкой 500мс, показывай курсор горизонтального ресайза.
Дальше граница должна перемещаться по клику и перетаскиванию мышкой влево - до минимальной ширины,
когда календарь с гориз. паддингами показывается полностью и не приводит к созданию гориз.
скролбара, вправо - на 70% общей ширины окна приложения.»

The sidebar today is a fixed 268px column; its width cannot be changed by the user at all.

## What Changes

- A pointer-resizable boundary affordance appears on the right edge of the left sidebar: hovering
  it grows a bright visual bar over the boundary and shows the horizontal-resize cursor; both the
  growth and its removal animate smoothly with a 500ms delay.
- Pressing and dragging the boundary moves the sidebar width live. Dragging left stops at the
  smallest width where the calendar (with its own horizontal paddings and the panel's inner
  padding) is still fully visible and no horizontal scrollbar appears anywhere; dragging right
  stops at 70% of the application window width.
- The resizer is hidden while the sidebar is closed (its slide toggle keeps working unchanged).

## Impact

- Affected specs: `specs/editor-ui/spec.md` — one ADDED requirement.
- Affected code: `apps/web/src/main.tsx` (resizer element, drag state machine, clamp math),
  `apps/web/src/style.css` (affordance visuals, variable-driven sidebar width). No domain, worker,
  sync or desktop-host changes; the graph authority is untouched (pure renderer view state).
