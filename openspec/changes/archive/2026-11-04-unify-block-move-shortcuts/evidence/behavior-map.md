# Observable behavior mapping

| Requirement/scenario | Implementation | Permanent evidence |
| --- | --- | --- |
| Alt movement / UM01 | Shared descriptors and main hint show AltRight/Left, same10-item menu | block-move-shortcuts unit, UM01 browser; exact allowed old menu hint migration |
| Alt subtree context / UM02 | Existing semantic indent/outdent task/flush/history/focus unchanged | UM02 rich subtree/caret/collapse/metadata and one-revision/undo; inherited BA05 and structure fixtures migrated only gestures |
| Exact gestures / UM03 | Physical resolver keeps guard ordering, retires horizontal AltShift, keeps vertical Alt and AltShift create commands | movement unit/property seed20261018/200runs, UM03 localized events/form/modifier cases; inherited reorder fixtures unchanged except one authorized obsolete AltRight assertion |
| Sibling focus / BN01 | planBlockNavigation same-parent snapshot neighbors | navigation unit/property seed20261019/200runs; BN01 skips descendants, exact boundaries and unchanged caret/graph; page hints expose all4 keys |
| Full tree / BN02 | Iterative full preorder independent of collapse, target path reveal in renderer only | unit reverse deepest-descendant/path validation; random forests; BN02 both directions automatically reveal nested collapsed ancestors without transactions |
| Isolation/ownership / BN03 | Physical Ctrl PageDown/PageUp, optional Shift, existing native scope guards; root/path validation | resolver guards, arbitrary-character property, BN03 native form/IME/modifier checks and owned notes-field traversal cannot enter another field |
| Save/retry/current focus / BN04 | Existing serialized task; target picked before flushleave, latest path/route/caret watermark checked after ACK; superseded navigation rejection cannot autofocus its old Retry menu; current error retains normal Retry | BN04 current rejected save retains source editor/draft and Retry focuses neighbor; held success and held rejection after explicit clickC both retain C focus and latest source content |
| Empty/scroll/max / BN05 | Existing leave-settle lifecycle, target UUID focus0, nearest scroll and transfer of max view | BN05 untouched empty retained at same revision, edited-empty deleted then restored by shared undo, offscreen sibling visible without sidebar scroll and ordinary-page max target usable |

New movement Vitest2unit+1property and navigation3unit+1property; focused9files/21tests. New movement3browser and navigation5browser cases are also run by two isolated real Cucumber features; each runner creates and tears down its own local runtime sequentially to avoid port4180 overlap.

All graph writes remain semantic content save/settle or existing structural/history commands. Clean focus/reveal produces no graph transaction. UUIDs and immutable projection authority remain in the worker; navigation view state contains only focus/path/ancestor identifiers. No worker/domain/protocol/schema/dependency/architecture decision change.

Planning repair trace: navigation-plan-repair.md and navigation-extension-manifest.json preserve the original PRE292/artifact snapshots, prior failed focused check and passed horizontal3-case browser run. navigation-first-run-analysis.md explains the two initial new browser fixture errors: a boundary no-op must retain the pointer's caret, not reset it to0. Successful transitions still require0. No production fix or assertion deletion was used for those fixture errors. All RED/failure evidence, seeds/timeouts/tolerances and old parity baselines remain.

navigation-stale-error-analysis.md records a separate production fix within BN04: the old Retry menu used to take focus after a held rejected save despite newer manual focus. The regression RED and GREEN are retained; final acceptance uses the subsequent *-final logs, rebuilt desktop and re-inspected images. bdd-summary-parser-analysis.md documents a wrapper false failure matching the successful title "BN04 failed save"; its summary regex is now line-anchored while still requiring exit0 and5passed, with genuine failure logs preserved.

The inherited navigation manifest freezes255paths. Original251manifest and seven original overlays are historical before the one explicitly authorized old assertion migration; eight navigation overlays preserve the exact approved extension baseline. Prior reorder POST253 remains historical for expressly mutable source/tests. No current normal-app/profile/draft mutation or restart is included in this change.

Parity retains existing pinned-oracle and explicit test-double/compatible:false provenance. These operator-requested keyboard bindings and focus gestures are validated by actual renderer/worker/browser/desktop wiring, not relabelled as new executable upstream UI parity.
