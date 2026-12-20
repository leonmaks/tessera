## Why

In the working Tessera profile on 2026-10-14, clicking a section title showed a pointer cursor and toggled disclosure. A section opened locally reset to its saved default after a normal application restart.

## What Changes

- Restore local disclosure of ordinary and nested sections from the same desktop profile across restart.
- In reading, restrict the pointer cursor and pointer disclosure to the painted icon. Text and the rest of the heading row activate editing. Preserve keyboard disclosure and the accessible title.

## Impact

Phase 07 editor UI and local renderer preferences. No migration, persisted graph attributes, sync or worker command changes. The pinned differential suite remains the graph and editor regression oracle. Tessera's presentation contract is tested in Chromium and the normal Electron profile.
