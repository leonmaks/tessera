# OpenSpec implementation verification — add-project-tree-and-shared-journal

## Scorecard

| Dimension | Actual result |
|---|---|
| Completeness | 28/30 tasks complete; every implementation/integration task1–7 accepted. Tasks8.1/8.2 are mandatory fresh POST/machine gate and subsequent sync/archive, still unchecked and not claimed complete. |
| Correctness | All21 ADDED requirements mapped below; all60 original scenario declarations/71 expanded examples executed in full BDD87/504, zero undefined/ambiguous/skipped. No MODIFIED/REMOVED/RENAMED requirements. |
| Coherence | D0 prerequisite lifecycles independently closed; D1 canonical UUID pages/blocks, typed worker-owned relations, immutable scoped frames, same-carrier capture/recovery, one acknowledged editing boundary and literal routes retained. No second graph authority/public raw write/public plugin API. |

## Requirement and scenario map

Every scenario has explicit real Given/When/Then branches recorded in ui-scenario-requirement-inventory.json. Numeric branch lines are navigation hints; concrete assertions and actual command outcomes are the evidence.

| Requirement | Scenarios | Implementation | Additional focused coverage |
|---|---|---|---|
| Project navigation uses live typed graph nodes | PJ01, PJ02 | project-tree.tsx; project-provider.ts | project-journals.spec.ts |
| Project hierarchy preserves identity and rejects cycles | PJ03, PJ04, PJ05, PJ06 | project-tree.tsx; closed project-journal-runtime/domain | project-routes.spec.ts; closed domain invariants |
| A scoped journal is a reference projection | PJ07, PJ08 | project-provider.ts; main.tsx | project-journals.spec.ts |
| Event associations are many-to-many relations | PJ09, PJ10, PJ11, PJ12, PJ55 | event-card.tsx; project-capture.ts; closed semantic commands | event-card.spec.ts; project-capture.spec.ts |
| Capture starts with content rather than required classification | PJ13, PJ14, PJ15 | main.tsx; project-capture.ts | project-capture.spec.ts |
| Pending creation retains recoverable input and replay identity | PJ16, PJ17, PJ18, PJ19, PJ52, PJ57, PJ59, PJ60 | project-capture.ts; same session carrier/closed receipts | project-capture.spec.ts; project-capture-invariants.test.ts |
| Recording date and local time have explicit meanings | PJ20, PJ21, PJ56 | event-card.tsx; project-journal.tsx; closed date validation | project-journals.spec.ts; original PJ20/21/56 |
| Task dates produce distinct roles for one task | PJ22, PJ23, PJ24, PJ25 | project-journal.tsx; event-card.tsx; closed task facets | project-journals.spec.ts; original PJ22–25 |
| Existing daily content remains intact | PJ26, PJ27, PJ28 | main.tsx; closed journal lifecycle/promote-block | journal.spec.ts; original PJ26–28 |
| Universal fields edit canonical content and typed metadata | PJ29, PJ30, PJ31, PJ48 | universal-field.tsx; event-card.tsx; canonical RichBlock | event-fields.test.tsx; event-card.spec.ts |
| Context changes use one acknowledged editing session | PJ32, PJ33, PJ34 | main.tsx; existing navigation; project-capture.ts | project-capture.spec.ts; event-card.spec.ts; desktop/project-journals.spec.ts |
| Projections are immutable revisioned reads | PJ35, PJ36, PJ49, PJ58 | project-provider.ts; closed workspace projections | project-journal-provider.test.ts; original PJ35/36/49/58 |
| Project and event addresses preserve routing compatibility | PJ37, PJ38, PJ39 | domain/routes.ts; main.tsx; existing desktop policy | app-routes.test.ts; desktop-policy-close-bounds-zoom.test.ts; project-routes.spec.ts; desktop/project-journals.spec.ts |
| Project view preferences contain presentation only | PJ40 | project-journal-view-state.ts; workspace-view-state.ts | project-journal-view-state.test.ts; project-routes.spec.ts |
| Schema bootstrap is explicit atomic and collision-safe | PJ41 | closed domain/runtime atomic bootstrap | original PJ41; closed domain/runtime tests |
| Compound commands participate in semantic undo | PJ42 | closed composition/runtime semantic history | original PJ42; closed composition/runtime parity |
| Project journal scope is explicit | PJ43, PJ44 | project-journal.tsx; main.tsx | project-journals.spec.ts; original PJ43/44 |
| Missing targets never become new entities by navigation | PJ45, PJ51 | project-provider.ts; main.tsx; project-capture.ts | project-routes.spec.ts; project-capture.spec.ts |
| Runtime graph identity is durable and initialized before readiness | PJ53, PJ54 | closed workspace identity/runtime readiness | original PJ53/54; closed identity runtime tests |
| Generic notes can gain meeting or task semantics safely | PJ46, PJ47 | event-card.tsx; closed event.promote | event-card.spec.ts; original PJ46/47 |
| Unsupported graph modes are explicit | PJ50 | main.tsx; existing missing/unsupported provider boundary | original PJ50; workspace-sections.spec.ts explicit unsupported capability Given |

## Actual current-source acceptance

- ui-candidate-r5-bdd.log:87scenarios/504steps PASS, including original71 and runtime-carrier16. Original feature SHA2564ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9 unchanged.
- ui-candidate-r5-web.log:252collected,251PASS, one unchanged pre-existing backlink-panel skip, no retries. Every active case executes; inherited skip is explicitly not counted as a passed test. Includes real same-origin HTTP UI and separately actual SQLite WASM/OPFS worker tests.
- ui-candidate-r5-package.log builds current Windows portable; ui-candidate-r5-desktop.log all31PASS/no retries, including same-file cross-shell, actual restart and held metadata/capture close. Source12 hashes unchanged since rebuilt candidate.
- ui-candidate-r5-focused.log:10files59unit/component/property tests PASS. ui-candidate-r5-verify.log:140files610tests PASS plus boundaries/specs/audit/typecheck. ui-candidate-r5-parity.log:21files41tests PASS, frozen upstream be800f171172c259d4dd942346e4d247a0783738. ui-candidate-r5-strict.log:30items0failed.
- Effective2531 prerequisite guard zero drift; original manifest/reports/archives/source evidence retained. Closed query repair alone admits private workspace-query source exception; no unreviewed previous-phase repair. Initial UI return PRE68e92f1b remains historical; fresh bounded repair PRE7e54dcb0/6008 and actual machine PRE precede exactly3 current UI production deltas. Supplemental fixture PREs qualify only their exact setup changes.

## Findings and qualifications

No missing implementation, unexecuted normative scenario or production design contradiction found in this implementation verification. This is the implementer's OpenSpec comparison, not independent POST approval. Remaining critical closure actions8.1/8.2 must be completed before task/change closure: fresh read-only POST PASS, actual machine POST, exact spec sync, archive and post-closure integrity/audit. Archive readiness is not claimed before those actions.

All failed historical aggregates remain FAILED; ui-test-repair-qualifications.md records actual defects, fixture root causes and independent fixture review boundaries. Session-local history is not persisted or normalized away: native PJ37 compares two separately reopened owners using an additional real restart, with original equality unchanged. UI and card title use one coherent frame; empty-block/day close behavior is retained.

Boundaries remain explicit: DB graphs only; React HTTP owner, separate WASM evidence; no upstream visual parity, OS-native IME/clipboard certification, crash-at-every-instruction or universal physical power-loss guarantee. Invalid typed field layouts expose all canonical blocks/retained drafts read-only for recovery/export, not a custom-layout repair editor. Email/SberJazz/full task manager/right-pane content and public plugin API remain accepted non-goals. No applicable implementation check was skipped; inherited browser skip is qualified separately and never asserted as coverage.


## Independent initial POST findings resolved in final r5

Initial independent POST1cd021e3 FAIL remains immutable with all5490 direct fingerprints and501 snapshots; its old implementation comparison stays byte-exact in ui-openspec-verify.md. This distinct r5 file is current implementation verification, not independent approval. F1 missing/removed/group scoped owner and F2 Note/Task participants have permanent real runtime/unit/browser RED and current complete green acceptance. The capitalization-only group-journal RED is qualified and not counted as a separate product defect. Missing-owner pending input remains copyable, deliberate deferral permits navigation, and failed residual original startup creation requests remain recovery-only without trapping subsequent transitions. Existing payload/O/carrier and domain receipt rules remain; current new operation IDs, successful ACK removals and foreign/reversed recovery are not reclassified.

R4 typecheck FAIL at unknown operation payload is retained; r5 validates with existing strict parseWorkspaceRequest, no cast or schema weakening. Recovery click30s/cleanup-mask RED, explicit5s visibility RED, readonly/defer GREEN, reload5s RED and reload/navigation GREEN remain separately preserved. Final current BDD runs AFTER current desktop packaging; earlier r3 native-build provenance is historical only. Details: ui-post-findings-red-qualifications.md, ui-recovery-continuation-qualification.md, ui-r5-boundary-validation-qualification.md.

All12 final UI source hashes match ui-candidate-r5-sources.json, exactly3 changed from r2 under repair PRE; other9/closed2531 and original feature exact. No required implementation verification skipped. Lifecycle8.1/8.2 remain mandatory self-actions, not an implementation omission or waiver: distinct fresh POST and actual machine gate, then exact spec sync/archive and closure integrity. No archive readiness claimed before those actions.
