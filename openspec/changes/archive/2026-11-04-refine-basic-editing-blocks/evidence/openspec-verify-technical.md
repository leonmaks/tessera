# Technical OpenSpec Verify: refine-basic-editing-blocks

Schema: spec-driven; repository-local planning root E:/dev/codex/tessera_2. Review covers current proposal/design/delta/tasks and the exact approved R1 exception. This is implementation verification by the implementer, not independent POST approval.

**Technical implementation/behavior: PASS. Process closure: pending task3.3.** See closure-protocol.md. Do not interpret this as9/9 task completion or archive readiness.

| Dimension | Result |
|---|---|
| Completeness | 8/9 tasks completed; all10 ADDED/MODIFIED requirements implemented. Only self-referential gate-closure task3.3 remains pending. No REMOVED/RENAMED entries. |
| Correctness | All10 requirements and32 delta scenarios mapped below; no missing implementation/scenario. |
| Coherence | Six design decisions followed; exact renderer/test scope, original PRE and supplemental R1 PRE, no domain/worker/parser/editor-core/dependency/schema change. |

## Requirement and scenario coverage

1. **The block gutter aligns bullets to the left edge**: main.tsx:1235 opts only canonical day plain blocks into basic presentation. The ordinary branch retains its22px fold and bullet geometry. R1 day-page-layout tests retain all original assertions on an ordinary parent/child fixture; journal firsttwo header tests remain byte-exact. r1-browser-green.log4layout cases PASS; preservation-r1-result.json retains all15 original assertions.
2. **Block contour is invisible in view mode and sage in edit mode**: ordinary selectors untouched; editor-menu regression viewing/editing cases PASS. Journal-specific replacement at style.css:210 uses only a1px bottom line. New browser cases2/5 confirm no outline, including shown menu; hover and gray line match leaves/parents.
3. **The shown menu owns the top of the edited block**: existing RichBlock menu flow/sticky geometry unchanged; old menu width/height/top/pinning/caret scenarios PASS. New browser case5 verifies full editing content and stable DOM with menu toggles; journal contour exception is scoped CSS only.
4. **The menu lives only inside the editing pass**: same conditional menu and pass lifecycle; existing outside-click/reentry/Escape/menu-button scenarios PASS; new case5 preserves DOM and removes read controls during editing.
5. **Focus survives application switches and follows in-app navigation**: existing focus-held/app-switch/return-to-editor scenarios PASS unchanged. Journal resize alone adds the narrowly approved capture-phase exemption in main.tsx:707; new case4 proves editor DOM, focus, caret, selection, graph snapshot and command count unchanged during another row's resize.
6. **The shown menu is an integral element of the edited block**: existing menu row/contour/rounding/Escape cases PASS; active journal underline is the explicit approved visual exception, leaving menu flow and editing identity intact.
7. **Pass switches keep block geometry at any nesting depth**: all existing full-view cross-branch/child/outside-click/DOM identity cases PASS. New cases2/3/5/6 verify selected/full heights, children below parents, chosen-height restoration after editing/fullscreen, actual paragraph rows and tall full-content scrolling without overlap.
8. **Basic journal blocks have three independent content views**: basic-block-presentation.ts:5/8 and basic-block-view.tsx:13 classify logical content separately from layout width; immutable UUID Map main.tsx:129; validated rich full renderer main.tsx:1512. New case1 covers absent/right/down, line/84px/full/cycle/shortcut and zero commands; case3 covers manual height restoration/fullscreen; case5 covers formatting/autosave/reload/rejected draft. Unit/SSR tests cover malformed/unclipped fallback, safe markup, cycle and controls. Permanent paragraph RED precedes its renderer fix.
9. **Journal descendant controls and guides reflect the authoritative tree**: BasicDescendantControl at basic-block-view.tsx:7 uses native summary only with children. main.tsx:1237 derives guides/indent from existing depth/children; original semantic selection/drag handlers retained. New case2 covers parent/leaf/native keyboard, independent descendants/preferences, all-level hover, guides and no bullets; case4 covers preserved selection. Worker/outliner tests and old structural/arrow regressions remain intact.
10. **Journal block height is resized through its bottom underline**: basic-block-view.tsx:57 owns captured pointer lifecycle and keyboard sizing; useEffect cleanup covers blur/unmount. Pure scale/clamp invariant uses200 fixed-seed fast-check cases. New cases3/4/6 cover pointer, cancellation/lost capture/blur, keyboard, chosen height, no activation/commands/caret loss, actual zoom, tall panel scrolling and no horizontal overflow. style.css:230 defines full edge,1px gray/4px blue, ns-resize and no corner grip. Permanent overflow RED/diagnosis precedes measuring-wrapper isolation.

All32 scenarios fall within these requirement groups and have implementation/test evidence; no renamed/removed behavior is claimed. Source naming, hooks, immutable view state, existing safe renderer/icon reuse and dependency direction follow repository patterns. Root date2026-10-14 appears only in isolated fixtures and the readonly live acceptance helper, never production.

## Executed acceptance

- Original and R1 fresh PRE plus actual machine PRE PASS, with genuine unit-focused-red.log/browser-red.log before related production and unmodified day-layout-original-red.log before authorized historical-test adaptation.
- Focused unit/property/SSR:9PASS. Final BDD:2scenarios/6steps PASS; runs full6-case browser suite. r1-browser-green.log:10PASS (new6 + layout4), no retries.
- browser-regressions-final.log:71PASS, no retries; includes browser worker OPFS ownership/shared semantic page-create tests. This does not claim the React Vite renderer itself uses OPFS authority.
- parity.log:21files/41tests PASS against frozen baseline; no oracle/fixture/tolerance/seed changes. These preserve the pinned compatibility contracts; intentional journal visuals are the explicit product extension, not claimed upstream UI parity.
- verify-r1-final.log:architecture/spec/phase audit/typecheck and all143files/624tests PASS. VITEST_MAX_WORKERS=2 is a supported scheduling limit; no timeout/assertion relaxation. Initial environment/resource/focus/output-directory failures remain retained with root-cause notes.
- Current desktop build PASS. desktop-regressions.log3PASS. live-desktop-result.json records actual current-build Electron rendering the existing real day with3roots/6blocks, revision107before/after, zero renderer commands, native marker/arrows and manual resize; no live seeding or raw writes.
- Preservation:8167 original files byte-exact plus exactly one R1 test exception with original snapshot/hash and all15 assertions retained;9 frozen candidate source/newtest paths unchanged. Original archive/PRE, pinned upstream and base unchanged.
- Strict all-spec validation:31items PASS; final audit rerun accompanies POST.

## Procedural issue and final assessment

CRITICAL for full workflow completion: task3.3 contains the verification/POST/machinePOST procedure itself and remains honestly unchecked. Independent technical POST and actual machine gate must finish before final9/9 verification; closure-protocol.md defines the bounded order. No critical implementation issue, warning or suggestion was found; no applicable implementation check was skipped. Full task completion and archive readiness are not claimed by this technical report.

Operational archive remains disabled: openspec/config.yaml requires committed parity evidence/regression fixtures; this user request does not ask for a commit. No archive, canonical sync or next phase occurs. After machinePOST PASS, mark3.3 and produce a final task-completeness report plus fresh read-only closure audit, keeping this pre-POST report unchanged.
