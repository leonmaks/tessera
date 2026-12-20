# RTS216 causal repair — explicit Phase07 scope extension

Operator explicitly requested RTS216 diagnosis/repair/acceptance/POST/archive2026-11-14, preserving every proof, R5 FAIL/unknown cause and CEM01. This repairs a new functional failure of the same active change; it does not start another roadmap phase. Frozen HEAD/upstream and six-file sort repair remain unchanged. Prior accepted Phase07 bootstrap is a read-only dependency until this explicit decision and fresh PRE/phase:pre authorize the narrow main.tsx change.

## Cause and evidence

Original R6 trace SHA25624b43a99d57f002ee8d3d36122bae44cc6787149eed52a4b863c95abe1890eae is unchanged. Read-only DOM decoder rts216-trace-forms.py/json and network extractor rts216-trace-network.py/json establish:

- At monotonic774185.375ms, applied filtering shows2 of3 rows and the exact session-only storage warning. persist emits this only when storage or graph UUID is unavailable.
- Browser workspace.identity starts773708.089ms and completes after530.892ms, at774238.981ms. It returns200 and the same durable graph UUID11704b87-379f-4213-88c5-6866ded519bd as other identity replies.
- At774356.294ms, the applied projection resets to3 of3. After reload, predicate controls are defaults and all3 rows remain visible. This is loss of applied settings, not merely stale form fields.
- main.tsx calls client.reload() before awaiting workspaceIdentity(); the first reload publishes content immediately. Content is rendered while ready=false and graphId is undefined. useRichTableViews constructs a session-only store and recreates it when graphId arrives, discarding the filter just applied to that temporary store.

The timing plus this explicit store lifecycle identifies the causal identity-readiness race. No evidence implicates SQLite, page.create, CEM01, digest corruption or the sort projection cache. Do not edit preference load/persist or draft reconciliation merely on a competing hypothesis. No new live profiling is needed.

## Narrow production decision

Only apps/web/src/main.tsx may change: keep the outer main pane, error/recovery surfaces and SectionMain mounted; render a plain loading message instead of its interactive content until the existing ready flag completes identity lookup (or established unsupported-capability fallback) and applySession. This prevents unscoped interactive table stores rather than inventing preference migration across an unidentified graph. Existing memory-only fallback remains usable after initialization. No graph identity, authority, protocol, semantic save, digest, persistence format or filter algorithm changes. This enforces the existing initialization boundary, not a new architecture decision; docs/ARCHITECTURE.md stays frozen.

Exact proposed main patch: immediately inside SectionMain, wrap its existing children in {!ready ? <p>Загрузка…</p> : <> ... </>}. Do not move/unmount mainPaneRef or error/recovery UI. Session applySession schedules requestAnimationFrame scroll restoration before ready; require existing session/stale-session/workspace-section-restore suites unchanged to verify mounting timing, restored drafts, focus and nonzero scroll.

New permanent files only: tests/unit/rts216-identity-restoration.test.ts, tests/fixtures/editor/rts216-identity-restoration.json, tests/bdd/features/rts216-identity-restoration.feature, tests/bdd/steps/rts216-identity-restoration.steps.ts. Exact pre-production proposals are rts216-proposed-* in evidence. No existing test/helper/timeout/fixture/assertion changes.

## Observable regression before production

BDD precedes production. RTS216-ID holds the real browser identity query while the graph snapshot has already loaded. Require the rendered workspace revision to match the seeded snapshot, loading content and no block/table controls before releasing identity. Then apply the original numeric predicate, confirm, reload, assert all4 predicate fields,2-of3 projection and unchanged authoritative snapshot. RTS216-LEGACY returns the established unsupported-identity capability response and requires usable apply/clear session-only filtering without graph mutation.

Run pnpm test tests/unit/rts216-identity-restoration.test.ts --maxWorkers=1 --reporter=json --outputFile=<exclusive evidence RED/GREEN path>. Expected RED before main edit: RTS216-ID fails on missing loading content while the identity is held; legacy case passes. New test deadlines60000ms only; all existing deadlines unchanged. Release held requests and close owned browser/runtime in finally on either outcome. Unexpected RED stops for analysis; no production patch until this expected failure is recorded.

## Acceptance and immutable evidence

After expected RED, apply exactly the readiness gate and pass the same regression. Focused checks include all previous8 sort suites plus preferences regression/unit suite; original RTS216 remains unchanged and must PASS including its delayed-digest unfinished draft assertions. Run original309-identity full browser acceptance with original predecessor BDD, input/view/sort benchmarks and all existing limits; run the3 adjacent session suites additionally. BDD includes new2 scenarios and existing STP/CEM/table scenarios; exact-name/nonempty/steps/hooks validation retained. Require full parity, normal pnpm verify, desktop build/7suites, strictall, machine scope/integrity audit, OpenSpec verification, fresh POST, actual phase:post and fresh archive closure. New required FAIL is a hard stop; no auto retry-until-green.

Old scope.json, repair-freeze.json, reports/launchers/manifests remain historical immutable inputs. New rts216-scope.json and check-rts216-integrity.mjs account for this explicit extension; do not alter old expected hashes. Before replacing the canonical PRE report with a genuinely fresh one, preserve its exact prior bytes in rts216-before/pre-implementation-gate.json. Proposal/design/tasks/control are explicitly updated planning artifacts with pre-update copies. All other V7 evidence entries remain immutable. Old6 sources remain byte-frozen; final new5-file freeze is separate. No Git commit, staging, cache/disk cleanup, raw writes or next phase.

R3 remains NOT_REPRODUCED/cause unresolved; R5 FAIL/cause unknown; R6 FAIL preserved. No current PASS proves either historical timeout fixed. CEM01 first-navigation history remains unresolved despite later navigation passes/C:/npm-cache cleanup. CEM10 caveat and E:cleanup context remain. No page.create timing diagnostic is part of this repair or acceptance.
