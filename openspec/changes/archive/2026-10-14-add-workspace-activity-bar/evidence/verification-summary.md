# Workspace activity bar verification

This report records verification and its limits. Independent acceptance and lifecycle closure are recorded separately in the fresh POST report, actual `phase-post.log` and `lifecycle-closure.md`; this report alone does not authorize archive.

## Requirements and executable coverage

| Requirement | Implementation | Observable checks |
|---|---|---|
| Explicit section selection | workspace-activity-bar.tsx, main.tsx, style.css | WS01–04: placement, order, hover, click, keyboard; browser native modified links |
| Coordinated context | workspace-sections.ts, main.tsx | WS05–10: namespace identity, both provider regions, unavailable Projects, disabled right toggle, cancelled late replies |
| Acknowledged navigation | workspace-navigation.ts, router.ts, main.tsx | WS11–16: held/rejected saves, source draft/session recovery, stale retry, latest target, no mutation/no-op; actual browser history, IME, menu and empty parent/leaf regressions |
| Compatible addresses | domain/routes.ts, router.ts | WS17–22: real editable UUID, both root URLs in browser/desktop, history, modified links, explicit URL priority, Settings |
| Independent view state | workspace-view-state.ts, main.tsx | WS23–28: scroll/target restore, malformed/deleted/oversized preferences, optional storage failure, transient widths/global visibility |
| Reachable activity bar | workspace-layout.ts, style.css, main.tsx | WS29–32: collapsed navigator, section search, narrow overlay, independent scroll and maximized exit |
| Retained sidebar visibility | main.tsx, style.css | Three retained slide/reload/search scenarios in app-shell.spec.ts |
| Bounded pointer resize | workspace-layout.ts, main.tsx, style.css | Four retained resize scenarios plus WS33–34; 25 viewport/zoom combinations and pointer cancel/viewport/section cleanup |

All eight ADDED/MODIFIED requirements are mapped. No REMOVED or RENAMED requirement exists. The delta has 41 declared scenarios, expanded to 44 executable BDD examples. `tests/bdd/steps/workspace-sections.steps.ts` resolves each to an exact unit/browser/desktop check and rejects zero selected tests; results are not substituted with a generic suite PASS. Additional property tests exercise rejected transitions, retries, actual history indices, provider order, total decoding and isolation from entity content.

## Coherence and qualifications

The graph worker remains the only graph authority. UUID entities are never duplicated between sections. The internal static registry is not a public plugin API. New literal roots extend the closed route grammar; existing URLs and desktop negative allowlist checks remain. Settings retains current section context. Preferences contain view state only; the existing session remains the single draft carrier. Projects honestly displays unavailable and the right pane has no blank column.

The real pinned DB navigation oracle compares matching canonical fixtures and asserts no graph changes. This qualifies DB invariants, not visual equivalence with Logseq. Existing editor test-double `compatible:false` remains. Synthetic browser composition events test application handling, not OS/native IME qualification. No new power-loss durability percentage is asserted.

The render-only opaque paragraph fallback has genuine unit/browser RED and fresh PRE before production repair. It preserves stored bytes. Two predecessor generated screenshots were overwritten by their hard-coded retained tests; see `screenshot-evidence-incident.md`. Historical hashes/reviews remain unchanged and the two original primary images are not claimed preserved. Screenshot output now uses Playwright's per-test directory, keeping static evidence intact on future runs.

## Final commands

| Check | Current result / evidence |
|---|---|
| `pnpm verify` | PASS, 499 tests / 118 files, 89.56 s; `verify-final4.log`. Includes boundaries, specs, safe phase audit, strict TypeScript, unit/property and parity suites. |
| Desktop build/package | PASS; `package-final4.log` builds renderer/runtime and the Windows portable bundle. |
| Full desktop | PASS, 28 tests, 1.6 min; `desktop-final4.log`. Includes portable restart, close/restore, real web/desktop comparison and new roots. |
| Explicit parity | PASS, 37 tests / 18 files; `parity-final.log`. These same unchanged parity tests also pass in current-source `verify-final4.log`. |
| Final focused repairs | PASS, 7 browser checks and 4 section-context tests; `green-final-journal-repairs2.log`, `green-context-revision.log`. |
| Browser coverage | `web-final5.log`: 206 passed, 1 failed, 1 pre-existing skip. The sole failure was the retained session-scroll fixture's key-existence/debounce race; `green-session-observation.log` passes all 6 session/section-restore cases after waiting for the same required scroll value. Combined evidence covers 207 distinct active cases; the failed full command is NOT relabelled PASS. |
| Screenshot destination repair | PASS, 2 retained browser cases; `green-screenshot-output.log`. Output destinations and documented fixture preconditions were the only browser changes after the main run. |
| Workspace BDD | Composite coverage of all 44 examples: `bdd-final2.log` records 43 passed and the retained hover failure; `bdd-hover-repair.log` passes that exact example (6 steps). `green-hover-readiness.log` passes five independent browser repetitions with unchanged timing/colors. Failed full BDD commands retain FAIL; no aggregate PASS is fabricated. |
| Final test typecheck | PASS; `typecheck-final4.log`, after the runner and fixture-precondition corrections. Production remains unchanged from final verify/desktop. |
| Fresh POST / sync / archive | Governed by independent reports and lifecycle evidence listed above. |

Cancelled or failed attempts in the evidence directory are diagnostic history, not acceptance results.

The one unchanged browser skip is `editor.spec.ts`'s phase-07 worker-derived backlink panel (`test.fixme`), outside this change. No workspace example remains unverified. Reviewer `/root/workspace_final_review` inspected both readiness corrections and accepted focused reruns for these test-only changes without repeating unchanged production tests. `bdd-final.log`'s seven unit example failures are runner-resolution failures, not behavioral RED; their standalone unit RED remains independent evidence, and all seven corrected bindings pass in `bdd-unit-bindings-repair.log` and the second full BDD run.

## Lifecycle inputs

OpenSpec status resolves this repo-local change and its sole delta to `specs/editor-ui/spec.md`, with all four planning artifacts done. The fetched specs rules require observable behavior, Given/When/Then scenarios and DB/file distinction; the merge will retain the established main purpose and all unmentioned requirements. The planned merge adds six requirements and modifies two, without removals/renames.

Archive operation guidance recommends committed evidence/fixtures. This workspace contains inherited uncommitted work admitted by the handoff; no mixed or unrelated commit will be manufactured for this advisory guidance. Evidence and regression fixtures remain on disk with independently reviewed fingerprints. The actual machine POST must pass before spec sync or archive. Archive is this task's lifecycle closure only, with the next phase disabled.
