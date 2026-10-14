# Generated evidence overwrite, 2026-10-14

Required retained browser tests in `tests/e2e/block-content-folding.spec.ts` wrote their screenshots to two hard-coded predecessor paths during the successor verification. This violated the intended frozen-file handling. The original handoff hashes and historical reports remain unchanged and are NOT claimed to match the new files:

- `openspec/changes/add-individual-block-folding/evidence/implemented-editor-menu.png`: original SHA256 `aa5051a1922b66d9f2f4d9189389eff045dfb6afb286b12f517b0bc4b125750b`.
- `openspec/changes/add-individual-block-folding/evidence/implemented-three-cases.png`: original SHA256 `8fdf3b44549234db3dc284399d5f0e438f3dc55e1df30ad2071e517cfb2e00c6`.

Those primary-checkout screenshot bytes were untracked and no exact recovery copy has been located. Frozen source-worktree screenshots under the integration carrier still exist unchanged, but their different hashes mean they are not substitutes. The overwritten primary files are accidental successor outputs, not historical acceptance evidence. No historical PASS, baseline hash or test assertion is being changed to conceal this.

The temporary containment routed output into this active change. The final containment uses Playwright's per-test `outputPath`, so later verification neither overwrites historical images nor recreates an incomplete active change directory after archive. The successor images already in this evidence directory remain static. This is a test artifact destination repair only. Fresh review must explicitly account for this incident and qualify historical screenshot preservation; implementation acceptance rests on fresh test results and untouched semantic assertions, not the overwritten predecessor screenshots.
