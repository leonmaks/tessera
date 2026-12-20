## Context

The existing document listener sees redo with body focus. The React root and individual block handlers own their current undo input.

## Goals / Non-Goals

Allow a second undo from body focus. Preserve current undo and redo ownership in active controls and preserve the graph worker's authority.

## Decisions

Extend the existing document-level history listener with an undo branch for events targeted at the document body. Reuse the physical key resolver, read current page undo availability, and call the existing undo handler. Keep the React-root and block handlers intact. The existing command pipeline sends one semantic history operation and projects the accepted state from the worker.

## Risks / Trade-offs

Only document-body events use the additional undo branch, so it cannot double-dispatch existing focused undo. Undo and redo retain composition and repeat guards. Keep the original desktop restart assertion after redo and extend the same fixture with a second branch that restarts after the second undo.
