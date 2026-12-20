# OpenSpec verification

| Requirement | Evidence |
| --- | --- |
| Ctrl+Shift+Z repeats the saved deletion once | The compact Electron regression presses Ctrl+Z, checks the original UUID and table, blurs to `document.body`, presses Ctrl+Shift+Z and asserts one revision plus the disappearance of that UUID. |
| An editable control retains the chord | The same regression presses the chord in the page title and compares the full graph snapshot before and after. The document handler excludes editable targets, dialogs and menus. |
| Full restart keeps the page without the deleted block | The regression shuts down Electron, checks process exit, launches a different process against the same SQLite graph and reopens the same page. |
| Physical key and modifier guards | The Vitest resolver case checks the localized key label and rejects composition, held repeats, handled events, AltGraph and unexpected modifiers. |
| Toolbar and keyboard run the same history action | Both use the same availability condition and call the existing semantic redo handler. Shortcut help describes the separate page and text-editor contexts. |

The RED Electron receipt records that the preceding build kept the block after Ctrl+Shift+Z. The first GREEN attempt reached successful keyboard redo and timed out during restart navigation. The revised test waits for the application shell and allows the already restored route to remain open. The next run passed the focused regression and all three existing table desktop scenarios.

The manual capture used the same test page with a recreated empty-block fixture because the block from the previous check was already removed. It records keyboard redo and process replacement at 760 × 190.
