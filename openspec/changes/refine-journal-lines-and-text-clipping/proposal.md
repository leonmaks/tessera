## Why
The operator reports curled underlines, flashing resize highlights, misplaced descendant arrows, and disclosure moving above still-visible text.

## What Changes
Match journal guides/underlines to the page-heading separator (#e4e9de). Paint one straight underline inset5px, keep5px hover radii. Hover delays500ms then fades160ms; exit fades160ms without delay; drag/keyboard feedback immediate. Bottom-align native descendant marker inside parent content area. Text disclosure and visible-line clipping share a midpoint threshold, so no text is painted after the marker's line.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- editor-ui: journal presentation only.

## Impact
Phase07 bounded continuation; supersedes earlier journal fully-visible-fragment selection and immediate hover. Canonical full-height page behavior is already superseded for basic journal blocks by prior operator decisions. Ordinary/event editors, graph, APIs and font stack unchanged. No migration; rollback source snapshots. Upstream pin remains frozen, existing parity corpus required.
