# Design

## Context

The React shell handles page undo. The page toolbar already invokes semantic `history.redo` through the same command pipeline. A structural deletion followed by undo leaves the page ready to redo, with no active editor required. The editor itself also owns a local text redo binding.

## Goals / Non-Goals

Make the keyboard and toolbar use the same page redo availability and command. Keep text-editor redo, input controls, and dialog shortcuts under their current owners. The graph worker retains authority over revisions, history, and persistence.

## Decisions

Detect physical `KeyZ` with Ctrl and Shift, using the existing guards for prevented events, repeat, composition and AltGraph. Use a bubbling page shortcut listener that also receives events when focus has fallen back to the document body. The page handler accepts the combination only when page redo is available and the target is outside editable controls, dialogs and menus. Keep this page shortcut separate from individual block actions. The shortcut invokes the existing action shared with «Повторить». The existing client sends one semantic operation, and the renderer consumes its accepted outcome through its usual path.

## Risks / Trade-offs

Redo must remain available when an undo restored a block and focus is on the page body or a page control. Listening outside the editable surface and preserving the editor's shortcut ownership keep both history paths independent. A compact Electron regression exercises the keyboard with document-body focus, verifies that a title input does not trigger graph redo, and reopens the same graph after a full restart. Existing pinned parity covers graph history and table invariants.
