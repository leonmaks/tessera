## Context

Native details elements in the reader mount with canonical open values. The editor holds disclosure in a local ProseMirror plugin, with read-to-edit seeding already defined. The ordinary exit has no handoff.

## Decisions

1. Capture editor disclosure synchronously in the existing focus exit and block-switch paths before the editor unmounts. The mounted block keeps one local return snapshot. Merely placing the caret again in the same editor is not an exit.
2. Reuse the editor's direct section path traversal for exporting local open and closed flags. Legacy fallback sections still count as sibling slots but supply no flags. The native reader applies overrides only to the same direct sections. Unsupported wrappers retain their existing projection.
3. Key the snapshot to the exact document the flags describe. For an untouched editing pass use the document captured at entry. For a pass with a content mutation use the live canonical document. A different current document uses its canonical defaults.
4. A separate mount without a handoff uses saved defaults. The handoff does not enter canonical content, graph transactions, save or undo. Actual edits use the existing save pipeline.

## Verification

RED Vitest and Chromium before PRE. Check both open and closed overrides at two depths, Ctrl+Enter and focus transfer to another block, the following return to editing, and a real edit saved through the existing pipeline. Verify native reader initialization and canonical data isolation. Run focused and adjacent UI tests, Cucumber, parity and `pnpm verify`. Repeat the acceptance in the normal desktop profile and undo any temporary fixture.
