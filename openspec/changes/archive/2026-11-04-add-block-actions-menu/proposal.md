## Why
Journal basic blocks have no discoverable structural controls. The operator selected the block-menu design, with a permanent ellipsis immediately before Created and a footer right-click shortcut, and explicitly replaced the old structural keymap with one Alt+Shift prefix.

## What Changes
- One block action menu for insert-after, insert-before, first/last in the current page or owned field, indent, outdent, delete, undo; show exact shortcuts in every item and trigger help.
- Footer ellipsis right-aligned before timestamps in basic journal blocks, equivalent footer context menu, Shift+F10, accessible keyboard navigation and local recoverable action errors.
- Physical-code Alt+Shift arrows/Home/End/Backspace and Ctrl+Z, independent of produced characters/layout; remove superseded Ctrl+Shift arrows and Ctrl+Tab bindings. Preserve plain text editing, formatting menu and metadata forms.
- All changes use existing semantic commands, worker authority and shared undo. No new dependency, schema, protocol or domain behavior.

## Capabilities
### Modified Capabilities
- `editor-ui`: discoverable block actions and explicit replacement of the neighbor/nesting shortcut product contract.

## Impact
Phase07 renderer and tests only. Previous changes are read-only prerequisites. Current committed base7f9417d is frozen; the prior phase's final POST and audit passed. No archive/commit/normal-app restart is implied.
