# Implementation verification

The OpenSpec proposal, design and editor-ui delta define RCE01. The task list keeps the POST, sync and archive step pending until the machine gate and archive have run.

| Observable contract | Implementation | Evidence |
| --- | --- | --- |
| A primary click opens editing at the exact empty row | The reader resolves the clicked row before it unmounts. A one-shot row address is valid only for the same canonical block document. The editor resolves it to an empty ProseMirror position. | Five physical Chromium and Cucumber cases assert the persisted insertion in plain text, consecutive rich blanks, an empty paragraph, a nested heading title and a nested body. |
| Stored breaks identify lines and the decorative end adds zero offset | Reader metadata lives on the textblock. The pointer uses the break's browser rectangle and counts stored breaks and UTF-16 text. ProseMirror confirms the line boundaries. | Focused reader markup and caret tests, including adjacent empty textblocks and nested section ordinals. |
| Existing text clicks, keyboard navigation and disclosure remain stable | Numeric offsets still use the original fallback. The reader/editor uses the existing activation, disclosure and save paths. | Existing Chromium caret, disclosure and vertical-navigation regressions. |
| Entering the editor does not mutate graph data | The row address is renderer-local and consumed at mount. Typing uses the existing semantic save. | The fixture compares the entire graph snapshot before typing. Desktop Electron repeats click and exit with the normal profile and checks graph equality. |

The delta adds a single requirement. The sync preview preserves the existing editor-ui specification byte for byte before appending it. The checkout pin and parity command are recorded separately. The new structured blank-line behavior is demonstrated by Chromium fixtures, not attributed to an upstream differential case.
