# Proposed repair after the first PRE

Status: reviewable proposal, not an admitted implementation scope. No production edits or model/gate policy changes are authorized by this document alone. The original 60 scenario declarations and 71 examples remain required.

## Problem

The prepared umbrella change couples four roadmap phases but requires a separate full verification and POST at each intermediate checkpoint. The first outliner-only scope cannot implement the existing admission unit's `event.capture.create`. `pnpm verify` selects that failing test. The current gate also requires `archiveAllowed: true` in a POST report, while the umbrella must not be archived before the complete feature is delivered. Existing structural parity files explicitly carry `evidence: test-double` and `compatible: false`; their successful runs do not provide executable upstream structural evidence.

Passing these checkpoints by excluding tests, rewriting expected results, claiming early archive eligibility or changing the machine gate would misrepresent progress. This repair instead makes each phase a complete independently reviewable change.

## Proposed carriers and dependencies

| Carrier | Roadmap phase | Observable delivery | Completion boundary |
|---|---|---|---|
| `add-project-journal-composition` | 02 | Trusted semantic preparation, one atomic commit, shared ordered content/metadata history | Structural BDD/contracts/properties, native pinned structural parity, full verify, PRE/POST; archive only this prerequisite |
| `add-project-journal-domain` | 04 | Pure typed project/event/schema/relationship/task planners using admitted composition | Domain BDD/contracts/properties, native property/ref/task parity, full verify, PRE/POST; archive only this prerequisite |
| `add-project-journal-runtime` | 06 | Single-authority integration, durable graph identity/receipts, commands, queries and recovery ports | Runtime BDD, real-file restart/atomicity/replay, browser transport, parity/full verify, PRE/POST; archive only this prerequisite |
| `add-project-tree-and-shared-journal` | 07 | Tree, general/project journal, universal event editor, routes and web/desktop user flows | All PJ01–PJ60 examples, full retained UI/desktop/parity/verify, independent POST; archive umbrella only after feature completion |

No prerequisite starts solely because another was archived. Each gets its own exact scope, frozen baseline, read-only predecessor fingerprints, reviewed handoff and actual PRE gate. The existing gate implementation and review/model policy stay intact. The umbrella tasks retain traceability to prerequisite results; archived prerequisite completion does not mark a missing UI scenario complete.

## Structural contract to finalize before renewed PRE

The outliner will expose a trusted in-process preparation interface, never an RPC raw-fact interface. Its input uses existing semantic structural operations (create page/block, update, move, rename) and optional validated UUID seeds. A prepared candidate can be read for planning but cannot publish, commit or register history. Typed domain planners contribute validated metadata effects inside the trusted worker. One explicit commit uses one caller operationId. Failed planning/commit preserves all authoritative facts, revision and both history stacks.

The prepared input remains a candidate, not a second graph authority. Structural invariants, reference derivation and order-token generation reuse existing outliner semantics. The concrete TypeScript interface will be documented alongside smallest failing structural contracts before production; no unsupported new entrypoint/import failure will count as behavioral RED.

History covers exact owned structural and metadata changes in a single ordering lane. Undo preserves unrelated foreign facts and rejects conflicting owned changes without popping the history entry. Redo retains page/block UUIDs. System schema/identity/creation receipts are explicitly retained; initialization and spent receipts are not user content. Retained structural commands keep existing behavior and parity.

## Planned exact scope by carrier

Structural production: `packages/outliner/src/index.ts` only. Tests: dedicated `project-journal-composition` unit/property/BDD files and a new pinned structural parity fixture/runner. Process: this prerequisite's OpenSpec artifacts/evidence, current control, source-map and verification ledger. No renderer/runtime/DB schema/gate/dependency changes.

Domain production: `packages/domain/src/project-journals.ts` and public domain exports; approved pure planner modules as named in its PRE. Tests: project hierarchy, many-to-many relations, schema collisions, title/date/kind rules, task bridge and native property/ref normalization. Worker integration remains a later scope.

Runtime production: named public domain protocol/command schemas, worker project/identity service and editor/query adapters, graph-client validation and transport adapters. Pending recovery codec is explicitly admitted here as a boundary adapter; renderer components remain a later scope. No second DB factory/authority or raw remote mutation endpoint.

UI production: existing shell/provider/routes/session/view-state integration and new project tree/journal/card/field components. The umbrella's final PRE will enumerate exact files and tests, including explicit no-provider predecessor fixtures and all retained editor geometry/save/caret behavior.

All paths become machine scopes only after respective plans and fresh PRE; the lists here do not grant a broad directory wildcard for production.

## Preserve admission evidence and assertions

The current admission logs remain immutable EXPECTED RED. PJ01/PJ14 runtime-port checks remain distinct from later real browser checks. The current runtime creation unit retains all its identity/revision assertions and runs at the runtime checkpoint. It is not converted into a test expecting rejection, skipped or deleted to obtain PASS. Its lifecycle placement will be explicit in the approved plans and review evidence, so a structural checkpoint cannot pretend to satisfy it.

The structural checkpoint receives its own BDD and smallest failing composition/history tests. These assert observable committed facts/reports, rollback and conflict behavior. Existing test-double comparisons remain labelled as such. New executable parity invokes pinned native DB/outliner functions, comparing canonical user UUID/content/subtree membership/relative order and atomic visible results; product-specific graph identity, receipts and class/route names are qualified extensions.

The final umbrella still must execute every prepared example and the complete runtime identity/capture assertions. The parent feature is incomplete until those commands, web/desktop tests and final gates pass.

## What needs operator decision

Approve splitting the implementation lifecycle into three prerequisite OpenSpec changes and the existing UI/feature umbrella, preserving the same product behavior and all tests. This adds planning/review/closure carriers beyond the prepared single-change scope. It avoids a gate-policy change and premature feature archive. After approval, author exact prerequisite artifacts, obtain fresh PRE and then resume implementation.
