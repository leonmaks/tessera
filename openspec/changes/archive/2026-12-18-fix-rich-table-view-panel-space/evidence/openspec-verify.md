# OpenSpec verification for fix-rich-table-view-panel-space

The change replaces unconditional no-reflow placement and the automatic side, below, and modal fallbacks. The closed trigger continues to use the owner pane's visibility. Settings open in a portal measured against the visible application window, align above the table, and may overlay application chrome. The open form uses the natural height of its sections. The placement helper preserves usable height and determines the exact temporary space. In a physically small viewport, the workspace allows scrolling from the form to the table and back.

The scoped stylesheet applies temporary space to the identified table wrapper. The renderer does not insert content into the native editor for that space. Focus, draft filters and saved sorting continue through their existing owner and session mechanisms. In the compact workspace, moving focus to the overlay's visible layer preserves the editing pass and Escape remains available.

| Verification dimension | Result |
| --- | --- |
| Coverage | Three added and two modified requirements map to the implementation and executed scenarios. The two removed requirements are superseded in the open settings path. See the [scenario map](scenario-map.md) and native report identities in the acceptance manifest. |
| Correctness | The native browser reports record 383 functional tests and the BDD logs record 103 scenarios. The retained differential suite checks the unchanged pinned oracle. Desktop checks exercise the actual built application in isolated profiles. |
| Design | Temporary space and geometry are local to the renderer. The native DOM, graph authority, data format and preference model retain their existing contracts. The geometry is a product behavior exercised in the candidate app. |
| Closeout | Independent POST and the machine transition gate follow this report. Main spec sync and archive follow those gates. |

The [verification notes](verification-notes.md) retain the original performance failure, the repaired edge cases and the first BDD stage 1 failure. The first three passing performance reports preceded the final compact-workspace focus routing adjustment. The unchanged native measurements use 900-pixel and larger viewports where that focus path is inactive. The acceptance manifest binds the verification receipts to the implementation files used for closeout.
