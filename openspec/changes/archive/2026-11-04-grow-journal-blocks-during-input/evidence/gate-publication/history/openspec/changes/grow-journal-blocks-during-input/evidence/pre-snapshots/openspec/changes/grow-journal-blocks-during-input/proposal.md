## Why
An empty basic journal block stays one line while typing and Enter adds clipped text. The operator requests growth of its lower boundary so all newly entered text fits.

## What Changes
Grow the current viewport after real local document edits (Enter/hard breaks, wrapping, paste, composition/formatting updates). Focus alone, navigation, remote snapshot echoes, static font/width changes and presentation controls do not trigger growth. Growth never shrinks the visible viewport; the newly grown height is retained as existing graph-scoped presentation. Ordinary/event editors and all existing manual controls stay unchanged.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- editor-ui: local input grows basic journal viewport.

## Impact
Bounded Phase07 continuation. Three renderer source paths, focused existing tests plus tagged BDD. Overrides prior expectation of clipping immediately after active typing; static clipping still works. No graph/API/schema/architecture changes. Same pinned upstream semantic corpus. No migration; rollback frozen source copies.
