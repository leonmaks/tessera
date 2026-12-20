## Context

The reader uses native details elements. Its open flags can differ from canonical attributes by the time the user activates editing. The editor's disclosure plugin currently seeds its positions entirely from canonical attributes. ProseMirror renders a trailing break after a terminal hard break, so the reader lacks the final empty visual row.

## Goals / Non-Goals

- Match visible sections and typography on mouse and keyboard entry to the same block.
- Preserve canonical content and existing local toggle semantics.
- Keep the 24 CSS px editor toggle and horizontal icon center. The 12 CSS px glyph is centered in that target. The guide begins below the glyph on its center axis, at its existing width.
- A fresh mount without a reading snapshot uses saved disclosure defaults. No persistence or reverse handoff is introduced.

## Decisions

1. Read the actual DOM flags before activating the editor. The temporary handoff belongs to the exact block document and is consumed by the next editor initialization. Traversal counts direct section siblings in each body. Fallback section slots count in sibling order, but opaque branches and fallback bodies cannot seed their descendants. The editor resolves the paths to its current ProseMirror positions, without changing document attributes. Duplicate titles have no effect.
2. For empty inline rows and a terminal hard break, append one decorative reader-only break. Keep persisted breaks and their text offsets. The decorative element does not add an offset to the reader-to-editor caret calculation. Opaque paragraphs without inline content remain on their legacy projection.
3. Reuse the shared CSS. Scaling the existing 24-unit geometry and two-unit stroke into a 12 CSS px mask renders the circle and lines at half size and stroke thickness.

## Verification

Prove both defects and the old icon dimensions with independent RED assertions. Cover mixed local disclosure at two depths, mouse and keyboard entry, saved attributes, repeated terminal breaks, empty rows, following section position, rendered glyph and stroke, guide width/axis, and the existing keyboard/pointer controls. Run focused renderer and Chromium tests, BDD, repository verification, parity and fresh PRE/POST. Restart the normal desktop profile and repeat the check in the specified block, restoring any temporary fixture.
