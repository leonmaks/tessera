# Executable acceptance mapping

Every normative Given/When/Then is executable. Each mapped exact shipped check must report `Running 1 test` and `1 passed`. Cache is per exact check; compound requirements run all listed checks. No fixture-only folding simulator substitutes for shipped UI.

| OpenSpec scenario | Executed shipped browser checks |
| --- | --- |
| Folding a parent leaves descendants visible | `tests/e2e/block-content-folding.spec.ts` — folded parent pass ends into a child without hiding descendants or overlapping their rows |
| Revealing a tree retains individual content preferences | `tests/e2e/block-content-folding.spec.ts` — parent own folding retains visible children and their state; existing tree control stays independent |
| Short leaf has only one presentation | `tests/e2e/block-content-folding.spec.ts` — short, long and multiline own content use distinct indicators without graph writes |
| Short parent still has no content folding control | `tests/e2e/block-content-folding.spec.ts` — parent own folding retains visible children and their state; existing tree control stays independent |
| Long single row is foldable | `tests/e2e/block-content-folding.spec.ts` — short, long and multiline own content use distinct indicators without graph writes; `tests/e2e/block-content-folding.spec.ts` — spaces and tabs retain actual first-row width and compact whitespace |
| Multi-row content takes priority over horizontal overflow | `tests/e2e/block-content-folding.spec.ts` — short, long and multiline own content use distinct indicators without graph writes |
| Internal rich containers are content rather than graph children | `tests/e2e/block-content-folding.spec.ts` — marked first row, empty first row, literal markup and internal containers use safe previews |
| Marked first row remains marked | `tests/e2e/block-content-folding.spec.ts` — marked first row, empty first row, literal markup and internal containers use safe previews |
| Opaque and nontext content remain identifiable | `tests/e2e/block-content-folding.spec.ts` — empty opaque content stays identifiable and folding preserves opaque payloads byte for byte; `tests/e2e/block-content-folding.spec.ts` — multiline inline attachment and opaque labels fold to one logical row without changing payloads |
| Initial empty row is not silently removed | `tests/e2e/block-content-folding.spec.ts` — marked first row, empty first row, literal markup and internal containers use safe previews |
| Markup stays inert in the compact surface | `tests/e2e/block-content-folding.spec.ts` — marked first row, empty first row, literal markup and internal containers use safe previews |
| Pointer expansion does not open the editor | `tests/e2e/block-content-folding.spec.ts` — short, long and multiline own content use distinct indicators without graph writes |
| Keyboard activation targets the same button | `tests/e2e/block-content-folding.spec.ts` — focused own button takes shortcut priority and retains focus through Enter and Space |
| Editing without the menu has no folding button | `tests/e2e/block-content-folding.spec.ts` — edit override and editor menu preserve full text, caret and DOM identity |
| Opening the menu preserves the full editing surface | `tests/e2e/block-content-folding.spec.ts` — edit override and editor menu preserve full text, caret and DOM identity |
| Closing the menu does not end the expansion override | `tests/e2e/block-content-folding.spec.ts` — edit override and editor menu preserve full text, caret and DOM identity |
| Leaving editing closes the menu and restores the content control | `tests/e2e/block-content-folding.spec.ts` — folded parent pass ends into a child without hiding descendants or overlapping their rows |
| One selected parent toggles only its own content | `tests/e2e/block-content-folding.spec.ts` — view shortcut targets one selected block and ignores ambiguous selection and editing |
| Editing and ambiguous selection do not receive the view shortcut | `tests/e2e/block-content-folding.spec.ts` — invalid view shortcut targets leave the keyboard event uncancelled and all preferences unchanged |
| A folded block opens fully for editing and folds back afterwards | `tests/e2e/block-content-folding.spec.ts` — folded parent pass ends into a child without hiding descendants or overlapping their rows; `tests/e2e/block-content-folding.spec.ts` — a rejected pass-end save previews the retained draft and recovery persists it |
| Autosave does not refold the editor | `tests/e2e/block-content-folding.spec.ts` — autosave and a rejected save retain the full recoverable editing draft |
| A rejected save retains the recoverable draft | `tests/e2e/block-content-folding.spec.ts` — a rejected pass-end save previews the retained draft and recovery persists it |
| Toggling never writes the graph | `tests/e2e/block-content-folding.spec.ts` — short, long and multiline own content use distinct indicators without graph writes |
| Old sessions and newly created blocks open fully | `tests/e2e/block-content-folding.spec.ts` — session restores own preferences and fullscreen override; old and invalid sessions degrade safely |
| Reload restores live preferences independently | `tests/e2e/block-content-folding.spec.ts` — restored draft opens fully and filters deleted own preferences independently of tree state |
| Fullscreen temporarily reveals all own content | `tests/e2e/block-content-folding.spec.ts` — session restores own preferences and fullscreen override; old and invalid sessions degrade safely |
| Unavailable local storage does not block use | `tests/e2e/block-content-folding.spec.ts` — remote content refreshes preview and unavailable local storage does not block toggling |
| Invalid restored preferences fall back safely | `tests/e2e/block-content-folding.spec.ts` — session restores own preferences and fullscreen override; old and invalid sessions degrade safely |
| A short row becomes long after a resize | `tests/e2e/block-content-folding.spec.ts` — width, font, zoom and indentation remeasure own overflow and wrap unbroken text |
| Zoom and indentation remeasure rather than truncate by character count | `tests/e2e/block-content-folding.spec.ts` — font width changes remeasure the same row and preserve preference without a button feedback loop; `tests/e2e/block-content-folding.spec.ts` — width, font, zoom and indentation remeasure own overflow and wrap unbroken text |
| A remote edit refreshes the existing preview | `tests/e2e/block-content-folding.spec.ts` — remote content refreshes preview and unavailable local storage does not block toggling |
| Long unbroken text stays reachable | `tests/e2e/block-content-folding.spec.ts` — width, font, zoom and indentation remeasure own overflow and wrap unbroken text |
| Bold survives leaving the block | `tests/e2e/block-content-folding.spec.ts` — supported marked text and hard breaks survive edit exit, compact viewing and full recovery |
| Line breaks survive leaving the block | `tests/e2e/block-content-folding.spec.ts` — supported marked text and hard breaks survive edit exit, compact viewing and full recovery |
| Markup typed into a block stays literal text | `tests/e2e/block-content-folding.spec.ts` — supported marked text and hard breaks survive edit exit, compact viewing and full recovery |
| Compact viewing never changes the rich document | `tests/e2e/block-content-folding.spec.ts` — empty opaque content stays identifiable and folding preserves opaque payloads byte for byte; `tests/e2e/block-content-folding.spec.ts` — supported marked text and hard breaks survive edit exit, compact viewing and full recovery |
| Entering a child from a parent pass with the shown menu keeps the parent's height | `tests/e2e/editor-menu.spec.ts` — editor menu: entering a child from a parent pass with the shown menu keeps the parent full height |
| The outside-click exit with the shown menu keeps the same geometry | `tests/e2e/editor-menu.spec.ts` — editor menu: the outside-click exit with the shown menu keeps the same geometry |
| No clipped read surface remains anywhere on the page after a pass switch | `tests/e2e/editor-menu.spec.ts` — editor menu: no clipped or overlapping row remains anywhere after a cross-branch switch |
| Toggling the menu inside a pass keeps the editing surface | `tests/e2e/block-content-folding.spec.ts` — edit override and editor menu preserve full text, caret and DOM identity |
| Returning to a folded preference keeps children below the preview | `tests/e2e/block-content-folding.spec.ts` — folded parent pass ends into a child without hiding descendants or overlapping their rows |

Additional concurrency check for rejected-save recovery: `a delayed rejected ending cannot overwrite a newer draft in the same block`; unit buffer regression also proves a newer write claim with identical plain text retains identity.


Inert-reactivation repair acceptance: `Compact viewing never changes the rich document` additionally executes the exact shipped test `pass mutation capture preserves native input, clipboard, history, list keymaps and toolbar changes`. It covers native insertText, clipboard paste/cut, drop, composition events, undo/redo, list Tab, toolbar formatting, untouched MR/fullscreen/navigation and pass reset; untouched outside-click/confirmation retains full snapshot equality in the opaque test. These are browser handler checks; synthetic clipboard/composition events do not claim OS clipboard or native IME qualification.

Final supplementary regressions: untouched empty confirmation preserves existing leaf/parent settle rules; repeated whitespace is covered by Long single row is foldable; multiline attachment/future-inline labels are covered by Opaque and nontext content remain identifiable. All 22 own browser checks pass in final-row-browser.txt. Each independent FAIL/real-app RED is retained before its bounded correction; the 41 normative scenarios and their exact steps are unchanged.

## Primary integration regression

The original 41-scenario mapping above remains intact. The bounded repair adds one normative scenario and its exact shipped check (42 total).

| OpenSpec scenario | Executed shipped browser check |
| --- | --- |
| Untouched confirmation reveals a newer canonical document | `tests/e2e/block-content-folding.spec.ts` — untouched folded confirmation reveals the delivered foreign document without replacing the open editor |
