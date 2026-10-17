## Why
Journal blocks need meaning without interrupting capture: note, meeting or task. The operator selected the summary/popover design and explicitly requires optional attributes and lossless switching.

## What Changes
- Add a note-default type selector after a reserved descendant-marker slot in every journal block footer.
- Meeting summary edits optional same-day start/end HH:mm; task summary edits optional start/end ISO dates. Note shows no extra attributes or project picker.
- Persist metadata on the existing block UUID through one semantic command; type changes retain text, rich document, descendants and hidden attributes across reload/restart.
- Preserve deliberately typed/attributed empty blocks from ordinary empty-leaf settlement; untouched empty notes keep existing cleanup.

## Capabilities
### New Capabilities
- `journal-block-types`: typed durable block metadata, validation, retention and defaults.
### Modified Capabilities
- `editor-ui`: footer selector/summary/popover and safe interaction with editing.

## Impact
Phase07 bounded vertical slice through domain, worker snapshot/semantic dispatch and React. Explicit additive editor-command/snapshot contract decision covers phases04/06 read-only dependencies only at enumerated files; no public upstream endpoint replacement. Existing event pages/project-journal projections remain separate unchanged capabilities: block classification neither promotes nor copies a block into a new event page. Graph-worker remains sole authority. No SQLite schema migration; additive schema-entity facts initialized on first real metadata edit. Rollback UI/code leaves facts intact (older strict snapshot consumers need matching runtime); never remove user facts. Pinned upstream be800f171172c259d4dd942346e4d247a0783738 remains fixed; operator-defined extension has no upstream visual oracle. Add candidate structural-invariant parity qualification and retain existing differential suite provenance. No dependencies, commit/archive/sync or next-phase transition.
