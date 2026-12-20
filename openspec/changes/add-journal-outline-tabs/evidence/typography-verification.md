# Journal typography measurement and coverage

The operator's installed Logseq 0.10.15 was measured through DevTools with the user's active theme and plugins. The selected `.ls-block .block-content` and its text link both showed 16 CSS px font size and 24 CSS px line height. Rendered Fonts reported Inter Regular on the text link. The comparable unformatted paragraph in the open Tessera journal showed Inter Variable, 14 CSS px and 24.5 CSS px. No document text was changed for the measurements. The follow-up adopts the measured size and line height while continuing to use packaged variable Inter.

The typography browser scenario checks normal journal text for notes, meetings and tasks in reading, editing and both modes of the individual tab. The existing offline test checks the actual fonts used for Cyrillic normal and italic text. The row typography unit checks a contextual default, explicit 14 px and resetting to inherited 16 px. The browser formatting and Electron keyboard fixtures check the matching menu value and retain their rich formatting, caret, storage and graph checks.

The installed Logseq observation is a product reference for this renderer decision. The pinned differential suite remains independent, with its existing disclosure fixture and native executable checks.

The first PRE review identified that changing CSS alone would leave the size control at its old 14 px default. The revised contract treats the journal's 16 px as inherited in both display and formatting. The CSS and toolbar fail-before results are recorded in `typography-unit-red.txt`, `typography-browser-red.txt`, `typography-toolbar-unit-red.txt` and `typography-toolbar-red.txt`.

The focused unit and contract checks passed 16 tests. The browser typography checks passed 3 cases. Electron passed 5 desktop cases for caret behavior, font overrides, navigation and restart. Tessera was rebuilt and the operator's window was closed normally and reopened in the same profile at 12:16 local time.

The expanded browser regression run passed 27 cases, including wrapped content, caret positioning, clipping at multiple zoom levels, heading size overrides and undo. Four BDD scenarios and all 50 parity cases passed. The final scope audit verified 101743 inherited paths outside the reviewed implementation and process scope. The eight paths added for the typography extension were checked against the inherited ledger before editing by the independent PRE reviewer.

Before any later spec sync, reconcile the superseded journal-specific 14 px requirements in the main editor-ui spec with this delta. The existing general default remains applicable to the other editor surfaces. The active change remains unarchived.
