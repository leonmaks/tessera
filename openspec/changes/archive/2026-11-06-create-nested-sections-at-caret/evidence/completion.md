# rich-editor-section-19 — complete

The existing block editing menu inserts a nested section at the current caret in an editable body paragraph or heading. The source row splits with its attributes, marks, links and hard breaks preserved. The new section opens locally and its plain empty title takes focus. The title of an existing section is not a block insertion target.

[SDD](../design.md) · [Specification](../specs/editor-ui/spec.md) · [BDD](../bdd/rich-section-insertion.feature) · [TDD](../tdd.md)

Independent PRE, repair PRE, POST and archive review passed, with actual machine gates and frozen evidence. Chromium: 78 tests. Cucumber: 24 executed scenarios. Electron: two isolated restart tests. Pinned graph parity: 47 tests. Full pnpm verify: 196 files / 808 tests. Strict OpenSpec: 28/28 after archive.

[Acceptance](acceptance.json) · [OpenSpec Verify](openspec-verification.md) · [Archive review](archive-review.json)

Two editor-ui requirements synced; 133 unrelated requirements preserved. The checked archive move preserved all 389 immutable review snapshots. Phase state is HANDOFF_REQUIRED with both authorization flags false. Git remains read-only.
