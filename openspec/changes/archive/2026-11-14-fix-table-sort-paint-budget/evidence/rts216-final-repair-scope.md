# Final RTS216 scope — two observed lifecycle defects

The operator requests RTS216 cause/fix/unchanged acceptance and successful POST/archive with allproof/R5FAIL/CEM01 retained. Initial ready-gate PREs remain historical. Their legacy-PASS-before-production condition was never satisfied and no production edit occurred. The immutable V3 regression instead exposed an additional genuine reader-handler defect. This explicit scope decision and fresh PRE supersede only the insufficient single-defect plan, never any test assertion or recorded failure.

## Causal evidence

Initial identity race remains established by R6 DOM/network: a filter is applied to a temporary graph-UUID-less store before identity response, then discarded when identity replaces that store. Keep exact proposed main readiness gate and original architecture/worker boundaries unchanged.

RED3's legacy case gets correct2of3 projection, session-onlywarning and unchanged graph, then its first clear after leaving editing fails3visiblevs4. The unchanged V3 diagnostic was separately reviewed, executed once and failed natively. All6 bounded DOM records were completed. Before clear there is0editor/1reader and no alert; after the one clear, local alert says “[tiptap error]: The editor view is not available. Cannot access view['dom']. The editor may not be mounted yet.” Applied projection stays2of3 while form fields reset separately to defaults because the click handler still calls setConditions after change catches the error. See rts216-dom-capture-analysis.json, raw snapshots and report; no second click was issued.

TableViewPanel.change captures liveEditor at render, but Tiptap destroys it asynchronously on editor unmount. At click time accessing that old editor.view.dom throws before store.set; catch renders the observed alert. Tiptap's public isDestroyed getter safely returns true when editorView is absent. Reader controls are intentionally available; their correct clear behavior must not be removed, reordered before commit or weakened.

## Exact additional source authorization, conditional on fresh PRE

Keep original6 sort repair sources immutable. New production is exactly:

- apps/web/src/main.tsx: exact previously reviewed rts216-proposed-main.tsx ready gate, outermain/SectionMain/error/recovery surfaces retained.
- apps/web/src/rich-table-view-controls.tsx: in change only, replace `if(liveEditor)` with `if(liveEditor&&!liveEditor.isDestroyed)` immediately before the cancel-resize DOM dispatch. Recheck at action time; skip only the unavailable editor-side event and proceed with existing validated view-only store.set. No preference/digest/root-map/commit/clipboard/sort or graph command edits.

V3 permanent tests, fixture, BDD/steps are final and remain byte-identical. RED3 is now the expected two-defect RED: identity missing-loading and reader first-clear failure. Diagnostic confirms the second causal boundary. No additional pre-production rerun is needed merely to relabel it. Both cases must PASS unchanged after the two exact patches. This is production repair of demonstrated defects, not accepting a failed legacy control or changing its expectations.

The prior numeric selector ambiguity and missing Tail were test-authoring defects repaired before production; all versions/failed reports/PREs/CRLF draft and failed precondition log remain. Their fixes changed no existing assertions; V3 adds a Tail preservation assertion. No further fixture or assertion modification is authorized.

## Integrity and acceptance

New rts216-scope-v2.json lists the2production+4test files; final6-file freeze is separate from the original6. Preserve originalscope, originalPREs and all historicalmanifests. New integrity-v2 script retains53k baseline/V7evidence verification, skips only authorized source paths after repair, independently verifies old6 and new6 saved snapshots and preserves original tests/CEM01. Before-new-PRE review mode validates installedV3 tests and unchanged main/controls baselines; production remains unedited until fresh PRE/phase:pre.

R7 focused and remaining launchers are unchanged: original RTS216 including delayed-digest draft, existing focused/preferences tests,3adjacent session/scroll suites,newBDD2exactnames; complete309identity UI plus original benchmarks/BDD/parity/normalverify/desktopbuild7suites/strict/gates. No page.create timing diagnostic. Stop on any requiredFAIL; no retry-until-green. Require OpenSpec verify,freshPOST,actualphase:post,ownedarchive/freshclosure,nextfalse. CEM01/CEM10,R3NOTREPROcauseunresolved,R5FAILcauseunknown,R6FAIL remain untouched.
