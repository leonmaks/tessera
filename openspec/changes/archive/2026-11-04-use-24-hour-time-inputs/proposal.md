## Why
Native time inputs can display AM/PM according to browser/OS locale. Operator explicitly chose HH24:00:00–23:59, midnight00:00, without24:00 or AM/PM.

## What Changes
- Explicit locale-independent HH:mm input for journal block meeting bounds and event-card local time.
- Optional empty fields, semantic saves, summaries, timestamps and stored values stay unchanged.
- Invalid/intermediate drafts remain locally editable with an accessible format indication, never graph values.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `editor-ui`: explicit24-hour time-of-day controls independent of browser locale.

## Impact
Phase07 UI presentation only. No protocol/domain/storage migration. Existing project-journals and block metadata HH:mm contracts unchanged. Pinned upstream be800f171172c259d4dd942346e4d247a0783738 stays read-only. Operator-specific fix has locale/browser and contract tests; existing parity provenance remains qualified, no native UI oracle invented. Rollback reverts UI without touching stored values.
