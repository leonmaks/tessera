# Archive checkbox byte-preservation repair

The guarded same-workspace move succeeded and the machine audit locked the next phase. The first archive integrity check rejected tasks.md because the final checkbox update used a text reader/writer that normalized CRLF to LF. The immutable32/33tasks-before-archive.md and every historical report/manifest remained unchanged. archive-task-newline-red.txt retains the actual failed check.

The live archived task file was restored from that exact saved byte array, replacing only the unique ASCII marker '- [ ] 10.3 ' with '- [x] 10.3 '. No checker, expected value, historical evidence or production file was modified. The existing permanent byte-level task invariant is retained. The required complete archive integrity, supplementary model-review integrity, strict validation and fresh independent archive review must now pass before completion.
