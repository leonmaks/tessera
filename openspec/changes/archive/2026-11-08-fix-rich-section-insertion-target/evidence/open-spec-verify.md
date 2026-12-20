# Implementation verification

The proposed change modifies one editor-ui requirement. The other requirements and prior nested creation scenarios remain part of the contract.

| Requirement | Implementation | Verification |
| --- | --- | --- |
| Create at the active caret on a new row | Validate the live selection and replace its source row with the preserved left fragment, section and continuation as applicable. Focus the new title. | Focused top-level Heading 2 and nested boundary cases, native menu activation, and reload. |
| Wrap selected text | Cut the ordered ProseMirror range from supported rows under one container. Move the fragments with their source attrs and marks, preserving unselected content on both sides. | Backwards same-row and multirow, hard break and empty middle row, deep nested heading with link/mark, and safe rejection of crossing sections. |
| Cancel immediate creation | Named Undo uses the active editor's existing cancellation event before graph history. The page control keeps its click across pointer-down. | Both real Undo controls restore a pending draft and the Cucumber fixture verifies backwards selection direction. |
| Undo a saved creation independently | Preserve pending predecessors through the serialized semantic save path. The final creation and previous typing reach the graph in separate operations. The page Undo click invokes ordinary graph history after acknowledgement. | Physical saved Undo for both standalone creation and a preceding pending text edit, with exact saved documents and revision checks. |
| Show the restored content after saved block-menu Undo | Compare the before and after worker documents and leave the still-current affected pass so it cannot republish the stale section. | The block menu is used after autosave. The regression asserts graph equality and no visible section, then types and saves the restored text. |
| Repeated pending undo cannot create a phantom history entry | Reconcile staged predecessors against each canonical draft, and validate queue identity after checkpoint acknowledgement. | Two named and keyboard undo paths preserve only the preceding text write. The next graph Undo restores the original document. |
| A recreated section saves after graph Undo | Determine acknowledgement from the current worker snapshot before suppressing confirmation or settlement. | RES20-07 and the isolated Electron reproduction compare the first and recreated graph documents after physical Ctrl+Enter. |

The focused UI fixtures use isolated data. Parity against the pinned Logseq checkout verifies surrounding compatibility. The local rich section command itself is covered by Tessera's own observable behavior fixtures.
