# OpenSpec verification: add-keyboard-shortcuts-dialog

Status: target implementation and tests PASS; overall acceptance BLOCKED by a newly created unrelated incomplete OpenSpec change and scope drift. Independent POST/phase:post/archive are prohibited until global checks pass. This implementation verification is not independent approval.

## Scope and requirements

Two ADDED editor-ui requirements are implemented without shortcut remapping or graph authority changes. Contextual keyboard shortcut reference maps to KS01 menu order/routes; KS02 actual context/complete catalog/retired bindings; KS03 search/clear/empty results. Movable accessible presentation maps to KS04 drag/perimeter/viewport/zoom/internal scroll and KS05 focus trap/command isolation/same editor/caret/selection/revision, including the permanent actual resize-control focus regression. Existing original historical POST FAIL and earlier immutable snapshots remain intact.

Operator decision2026-11-04 resolves the Settings fixture conflict: establish an opened canonical day with an acknowledged, rendered saved note before capturing revisionBefore. All original settings expectations remain unchanged, including no graph revision through preference change/history/reload. The seed uses existing semantic commands, not raw writes. Settings RED genuinely loses the empty day on return; GREEN passes3/3. Existing journal regressions remain unchanged and pass, including erased leaf/day removal after autosave, CtrlEnter, reopening fresh identity, ordinary-page preservation and never-opened-day protection. No application lifecycle code changed.

BDD adds a Settings acceptance scenario; its Then executes all3 actual settings browser tests. The original scenario executes all5 KS browser tests. Outputs default to ignored .tmp/keyboard-shortcuts-bdd; optional TESSERA_SHORTCUT_EVIDENCE_DIR directs this acceptance to fresh dated evidence, so future runs survive archive without rewriting historical evidence.

## Final measured acceptance

| Check | Result / evidence in completion-2026-11-04 |
|---|---|
| Fresh independent PRE and actual phase:pre | PASS / pre-review.md, phase-pre.log |
| Focused Settings RED then GREEN | genuine missing-day failure then3/3 PASS / settings-red.log, settings-green.log |
| Exact final pnpm verify | 176files/706tests PASS, typecheck/boundaries/specs/audit PASS / verify-final-sequential.log |
| Separate pnpm test:parity | 22files/42tests PASS / parity.log; existing provenance unchanged |
| Full required browser set plus unchanged journal | 84/84 PASS, workers1/retries0, no source reload / browser-acceptance.log |
| Actual isolated Cucumber | 2scenarios/6steps PASS, actual5+3 browser cases / bdd.log, bdd-browser.log, bdd-settings.log |
| Build and isolated offline Electron | PASS / build-desktop.log, desktop-smoke.log, desktop-smoke-focus-repaired.json |
| Visual inspection | Normal+narrow PNGs reviewed by implementer and independent reviewer / visual-review.md, post-independent-checks.json |
| Preserved files | 554unaffected source/test files,3906archived files,583inherited entries PASS / integrity-final.json |

Initial failed fullverify5 cases remains verify.log; environment.md explains actual Git shell onD and excessive default concurrency. Same8 related tests pass with corrected PATH and official VITEST_MAX_WORKERS=1, without timeout/seed/assertion/baseline changes. The first exact-final verify-final.log collided with concurrent Playwright test-results cleanup during boundary traversal; final sequential verify avoids that race and passes all706. Failed logs are retained, never counted as PASS.

## Closure

Task3.1 remains pending because final global validation/audit now fail on the external draft. Task3.2 requires fresh independent POST, actual phase:post and final active safe audit. Only then sync the exact two-requirement main-spec-after.md draft and archive to2026-11-04-add-keyboard-shortcuts-dialog. Archive instructions/specs rules were fetched; existing main title/Purpose and unrelated requirements are preserved. Operator explicitly authorizes archive without a commit; optional archive guidance recommending committed fixtures is advisory and does not cause an unsolicited commit. No new upstream equivalence is claimed.

Original live-path reports/manifests remain historical and byte-preserved through explicit archive relocation; pre-sync main spec is snapshotted. After archive retain HANDOFF_REQUIRED/NEXT_PHASE_ALLOWED:false, no new phase. Existing gate unconditionally requires the old active directory even in HANDOFF_REQUIRED, so a post-archive safe audit would report the known absent-active-directory limitation. All required implementation/POST audits must pass before archive; no gate-code change is authorized. Normal app/profile, OS clipboard and graph data untouched; old runtime assets retained for any existing window.

## External concurrency blocker — 2026-11-04

After exact final verify completed706/706, an unrelated openspec/changes/rich-editor-section-01/.openspec.yaml appeared (LastWriteTime22:06:52 host Europe/Moscow). It contains only schema/created metadata and no delta. Final strict validation reports30passed/1failed31items; final audit reports its new yaml outside approved scope. Root neither created nor modified this change. Required checks are FAIL, never waived. No POST PASS, phase:post, sync or archive has been performed. User was informed and asked to wait for the owning task to finish valid artifacts. Admission of any frozen foreign overlay requires explicit planning/control decision and fresh review; no foreign edits or deletion are authorized. All target test results above remain measured evidence, not overall closure.
