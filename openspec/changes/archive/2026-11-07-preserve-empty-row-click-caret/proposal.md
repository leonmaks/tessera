## Why

Clicking a blank visual row in reading can mount the editor at the start of the block. Chromium can identify the hit as a parent element boundary, while the current reader-to-editor offset accepts only counted text and break nodes.

## What Changes

- Preserve the clicked empty row through reading-to-editing activation.
- Handle standalone empty paragraphs and leading, interior and trailing hard-break rows, including nested section bodies and titles.
- Keep existing text hit testing, keyboard navigation, typography, disclosure and semantic save behavior.

## Impact

Phase 07 renderer and editor caret initialization. This is a Tessera UI behavior, with no migration, data format, graph authority or upstream contract changes. The pinned differential suite covers inherited invariants.
