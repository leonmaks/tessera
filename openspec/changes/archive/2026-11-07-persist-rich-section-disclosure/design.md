## Decisions

1. Keep disclosure in a versioned browser preference keyed by graph and block UUID. Store direct section path flags and the exact canonical document version key. Parse the preference at the boundary. Ignore a missing, malformed or nonmatching value and keep an in-memory value when storage fails. A disclosure gesture writes synchronously. No profile preference is sent to the graph worker.
2. Reuse the native reading and ProseMirror disclosure paths. In the reader, a disclosure gesture records the actual DOM flags after changing the native open property. In the editor, the node-view toggle publishes after its local transaction. An edited document records the mapped flags against its live canonical version through the existing draft callback. Untouched defaults continue to come from the document, and saved open values remain unchanged.
3. Give the native summary a decorative icon element at the existing visual position. Only that element uses the pointer cursor. Summary text uses the text cursor and the block's ordinary activation path. Keyboard or accessibility activation still uses the named native summary control. Preserve the editor's larger toggle hit target and preserve shared icon, guide, typography and gutter geometry.
4. At restart, matched preferences initialize both the read surface and direct editor entry. Existing exact-document handoff remains in effect between mounted surfaces.
5. Publish a reader toggle to React as well as to the native details property. A replacement document mounted into the same reader immediately gets its own flags. Align the inherited RES01-05 pointer binding with the now separate icon and title targets.
6. Treat ordinary primary input on linked title text like other title text. Keep the link's keyboard and modified pointer activation.

## Verification

Before production obtain failing renderer and Chromium fixtures and fresh PRE. Cover cursor ownership, icon-only pointer activation, title caret, native Enter/Space, restart and independent nested values from both modes, stale content guards and graph isolation. Verify focused Vitest, Chromium, Cucumber, `pnpm verify`, pinned parity and actual Electron restart in the long working journal block. Undo any temporary graph fixture.
