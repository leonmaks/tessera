## Why

On 2026-10-14 in the normal Tessera profile, entering the long block's editor closed a manually expanded section. With disclosure matched manually, one section measured 79.5 CSS px in reading and 104 in editing. The extra editor line also displaced sections below it.

## What Changes

- Carry the current reading disclosure into the editor for the same block and document, including nested sections.
- Reserve the same line boxes for empty rows and terminal hard breaks in both modes.
- Render circle-plus and circle-minus in 12 CSS px with a 1 CSS px stroke. Preserve the disclosure target, text gutter and 1 CSS px vertical guide.

## Capabilities

### New Capabilities

### Modified Capabilities

- `editor-ui`: Local section disclosure, matching reader/editor geometry and compact disclosure glyphs.

## Impact

Phase 07 renderer, editor initialization and regression tests. The graph schema, saved `open` values, undo and upstream baseline remain outside the change. The user explicitly requested the reading-to-editing behavior and the smaller icon stroke.
