# OpenSpec verification

| Requirement | Verification |
| --- | --- |
| Ctrl+Z works from the document body after redo | The compact Electron regression asserts body focus after Ctrl+Shift+Z and sends the second Ctrl+Z without any focus change. The previous build is expected to leave the block absent at this step. |
| Undo restores one original block and its empty table | The regression checks one revision, original UUID, parent, page, order and rich document. |
| Restart preserves the restoration | The regression closes the original Electron process, opens the same graph with a different process and checks the original block and its empty headerless 1 × 1 table. |
| Existing redo and focused controls retain their behavior | The redo-only restart case and the title input guard run alongside the new case. The production branch accepts the body target only and reuses the established physical undo resolver. |

The separate visual run uses the block restored during the preceding check on the same test page. Screenshots cover the absent block after redo, restoration by keyboard and complete process restart at 760 × 190.
