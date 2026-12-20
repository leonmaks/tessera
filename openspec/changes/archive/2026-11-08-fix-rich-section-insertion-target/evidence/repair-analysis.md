# Review of first implementation and saved-undo regression

The focused Chromium run passed the six behavior cases. The unsupported cross-body test correctly observed a disabled action and the new explanatory message. Its stale case-sensitive fragment expected a lower-case word. The updated test pins the explanatory text and retains the disabled and graph equality assertions.

The additional saved-undo fixture types into a dirty block, creates a section, waits for the authoritative document and uses the real page button. The trace shows the prior character and section being committed together. The pointerdown on the page control triggers ending work, which can disable the button before its click. The trace contains a section content set and a settle but no history.undo. Fix both independently. Leave the page control inside the editing interaction until click, and queue the preceding pending document ahead of section autosave. The second write uses the existing graph worker path.

The new fixture requires the exact prior draft to remain after a single named undo. The expected revision difference accounts for one preceding text save, one section save and one semantic undo. A separate existing fixture checks a standalone creation and saved page undo.
