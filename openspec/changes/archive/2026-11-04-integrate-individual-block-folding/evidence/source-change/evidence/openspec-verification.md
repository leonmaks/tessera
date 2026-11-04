# OpenSpec implementation verification: add-individual-block-folding

Implementation verification: PASS. All 11 requirements and all 41 normative scenarios have production and acceptance coverage. Lifecycle task 5.3 is complete: distinct fresh independent POST PASS and executable phase:post PASS are recorded. Archive eligibility does not perform or authorize archival, merging or a new phase.

| Dimension | Result |
|---|---|
| Completeness | 19/19 tasks complete; independent POST and machine closure passed. No missing production requirement or acceptance scenario. |
| Correctness | 11/11 requirements, 41/41 exact normative scenario mappings, 201/201 folding BDD steps and 190/190 complete BDD scenarios (836/836 steps). |
| Coherence | Own-content preference is independent of tree visibility, immutable graph snapshots and semantic commands. Existing editor-core/schema/worker contracts remain unchanged. Stable design and preserved PRE/FAIL dependencies match canonical PRE fingerprints. |

## Requirement mapping

| Requirement | Implementation / acceptance |
|---|---|
| Individual content folding is independent of the block tree | main.tsx independent foldedBlocks; existing tree state untouched; browser parent/child independence, short-parent and nested pass geometry, pure UUID property invariants. |
| Content determines whether an individual folding control exists | projectBlockContent/contentViewMode plus measured BlockContentView; short/long/multiline/structural browser cases. |
| Folded previews preserve a safe first-row projection | safe validated runs/marks, empty row and opaque labels; unit, property and browser exact document/inert markup checks. |
| Folding controls are stable and accessible | native right button with localized labels and own aria-controls/expanded, focus priority, native Enter/Space, no edit activation; browser and component coverage. |
| Individual content controls and editor menu use separate contexts | read-only button, editing full-width MR top row and original editor DOM; existing menu and new override/pass checks. |
| Individual folding shortcut acts only in view context | physical Ctrl+Shift+Space single selected UUID or focused button, editable/multiple/short targets uncancelled; explicit negative event tests. |
| Editing temporarily overrides individual folding | full edit/fullscreen with stored preference retained, autosave and pass exit recovery, delayed rejection preserves newer draft; UI pass mutation guard prevents initialization persistence. |
| Individual preferences are local and durable | optional session foldedBlocks with absence/validation/live filtering, independent tree, editing restoration and storage-failure browser cases. |
| Content classification follows current layout and authoritative data | ResizeObserver/font/viewport/sidebar/zoom/depth measurement, full URL wrapping, remote snapshot preview refresh. |
| Read-only formatting matches editor | existing safe renderer, actual supported bold/italic edits, hard breaks, literal markup and byte-exact compact/untouched reactivation assertions. |
| Pass switches keep geometry at any depth | unchanged expanded menu/child regressions plus compact parent/child/fullscreen/mobile checks; no DOM recreation or leftover clipping. |

## Executed verification

- Focused unit/property: 5 files, 76 tests PASS (`green-inline-row-focused.txt`).
- Final full verify: architecture boundaries, specs, safe phase audit, strict typecheck and 111 files/472 tests PASS (`final-row-verify.txt`).
- Real browser regression: 76 tests PASS, including all 22 folding checks and standing editor/menu/structure/caret/interior/rich-save checks (`final-row-browser.txt`).
- Complete current-source BDD: 190 scenarios, 836 steps PASS (`final-row-bdd.txt`), including all 41 normative folding scenarios and their 201 exact steps. The earlier tagged log `final-folding-bdd.txt` remains historical evidence, not a substitute for the final contract checks.
- Existing parity: 17 files/36 tests PASS (`final-row-parity.txt`), no baseline, fixture or test-double qualification change.
- Strict global OpenSpec: 24 items PASS (`final-row-openspec.txt`). Web production build PASS (`final-row-build.txt`); existing large-chunk advisory remains.
- Actual UI screenshots inspected: `implemented-three-cases.png` and `implemented-editor-menu.png` match the approved button/menu layout.

## Evidence and limitations

Independent initial FAIL and all RED/fixture attempts are retained with diagnosis. Fresh PRE/machine PASS preceded each production repair; no failing assertion or standing test was weakened. Full BDD's first attempt passed 188/190 with only the two missing-POSIX-shell launcher checks failing; a second attempt with Git usr/bin prepended shadows native tar.exe and fails nine packaging scenarios (preserved in final-all-bdd-with-shell.txt). The final same-code rerun appends Git usr/bin, retaining native System32 tar.exe and resolving sh, without changing tests.

This is explicit candidate product-extension acceptance. The pinned upstream browser adapter remains unavailable; existing test-double compatible:false stays unchanged. No new L5 equivalence, OS clipboard or native IME qualification is claimed. Browser composition/clipboard handlers were exercised through synthetic events and native text insertion. No graph migration, raw writes or next-phase transition is introduced.

The later independent whitespace POST FAIL remains byte-exact in post-review-whitespace-fail.json; regression-first red-whitespace.txt/green-whitespace.txt validate the bounded CSS preservation fix for repeated spaces/tabs. All final-row-* accepted runs follow both corrections. The later independent empty-confirmation POST FAIL is preserved in post-review-empty-confirmation-fail.json. Regression-first red-empty-confirmation.txt reproduces the skip; green-empty-confirmation.txt and all final-row-* logs validate the bounded canonical-document settle correction. See empty-confirmation-repair.md. The latest inline-first-row POST FAIL is retained byte-exact in post-review-inline-row-fail.json. Permanent unit, property and browser RED precede the helper repair; green-inline-row-focused.txt passes 76 tests and green-inline-row-browser.txt passes all three bounded regressions. See inline-first-row-repair.md. Final-whitespace-bdd.txt was cancelled after correctness FAIL and cannot count as acceptance. No unresolved production correctness, missing-scenario or design-coherence findings. Independent POST and machine lifecycle closure PASS in post-implementation-gate.json and final-row-machine-post.txt. Archive, main-spec synchronization, merge and next-phase start have not been performed.
