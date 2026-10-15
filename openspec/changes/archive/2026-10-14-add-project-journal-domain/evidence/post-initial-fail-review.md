# Fresh independent domain POST review — FAIL

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; precise serving identifier unavailable). Session `/root/project_domain_post`, 2026-10-14. This reviewer did not implement production or change source, tests, planning, control, baseline, fixtures, expectations or prior evidence. Only this report, its primary POST JSON and new immutable post-review snapshots were written. No machine POST, archive or successor transition was performed.

**POST FAIL. The domain carrier is not complete and is not eligible for archive.** The green required suites do not override the concrete namespace-contract failure below. Runtime, UI and the umbrella feature remain incomplete and disabled for progression. No previously issued POST PASS is being replaced: this is this session's first verdict.

## Blocking finding

**[P1] Preserve existing ordinary-page title equivalence in project/event planning.** `packages/domain/src/project-journals.ts:212` compares stored titles using `toLowerCase()` equality. The existing semantic page runtime at `packages/graph-worker/src/portable-page-runtime.ts:13` uses `localeCompare(title, undefined, { sensitivity: "accent" }) === 0`. These relations differ on this host. An existing ordinary page titled `Σ` resolves a request for `ς` to the same UUID; an existing `Café` resolves decomposed `Cafe\u0301` to that same UUID. The new planner nevertheless accepts a new project under the equivalent name and assigns a new event the unsuffixed equivalent stored title.

This contradicts the frozen handoff's ordinary-page namespace, PD04 collision rejection and PD07 first-free readable title, plus umbrella design D1's explicit preservation of current page lookup semantics. It is not an approved product extension. The common helper affects project create/rename and event creation/renaming paths. When such plans are later committed, normal page lookup can resolve multiple feature/ordinary entities through the same existing name relation, undermining collision refusal and explicit UUID ownership.

Independent `post-review-snapshots/namespace-contract-probe.mjs` invokes the actual unchanged `executePageCreate` over a read-only page port, verifies both requests resolve to the existing UUID without writes, then invokes the actual new planner over the corresponding ordinary-page snapshot. It captures four mismatches: project creation should reject both pairs with PAGE_TITLE_COLLISION; event creation should choose `ς (2)` / decomposed `Cafe\u0301 (2)`, but uses the unsuffixed names. The preserved `namespace-contract-fail.log` records exit1 and the four failures. This is executed candidate-versus-existing-contract evidence, not a proposed hypothetical or an upstream-equivalence claim.

Repair must retain the current namespace rather than alter the baseline, normalization, comparator oracle or expectations. Add permanent regression tests, include project/event rename coverage of the common helper, and keep existing title no-op/suffix behavior. If the portable contract needs an injected title-equivalence port, make that decision explicitly in the active planning artifacts and obtain a new fresh PRE and actual machine PRE before implementing that contract change; do not silently add a host-dependent domain effect or redefine existing page lookup. Afterwards rerun all required final-source checks, OpenSpec Verify and a fresh independent POST. Preserve this FAIL and its immutable reproduction.

## Independent verification and scope

- `pnpm verify`: exit0, PASS, 536 tests / 124 files, including boundaries, specs, safe audit and typecheck.
- Focused unit/property command: exit0, PASS, 17 tests / 2 files; original seed20261014 and 50 generated runs unchanged.
- `pnpm test:parity`: exit0, PASS, 40 tests / 20 files, including the new pinned typed-reference comparison and retained property/task checks.
- Domain plus retained phase04 BDD: exit0, PASS, 15 scenarios / 49 steps.
- Strict OpenSpec validation: exit0, PASS, 30 items.
- Concrete no-cast portable type contract with repository TypeScript options: exit0, PASS, zero diagnostics.
- Independent preservation audit: composition97, archived repaired POST91, deferred runtime3 and current PRE80 fingerprints all match. Original thirteen unit cases retain their exact historical byte prefix. HEAD remains ff007f57ceb98d8781077014dafb220474541412 and upstream remains be800f171172c259d4dd942346e4d247a0783738.
- Eleven supplemental adversarial assertions pass for malformed registry bindings, class parents, reserved seeds, calendar boundaries, undefined-only edits, unrelated class preservation, input nonmutation and deep plan immutability. An initial unshimmed tsx launch failed before assertions at the known Windows uv_os_get_passwd ENOMEM boundary; rerunning with the existing documented shim passed, without product changes.
- The final independent namespace probe is exit1, **FAIL**. It takes precedence over the passing suites.

Production scope is the new pure domain planner and exactly one additive index export. Accumulated composition paths are read-only dependencies; no runtime/outliner/DB/UI implementation was admitted or altered by this review. Planning has no graph mutation port, stores no graph authority, imports no platform dependency and returns portable immutable semantic intents and typed effects. No fixture-specific shortcut or raw public write endpoint was found. Reserved bootstrap, exact unique associations, hierarchy validation, participant references, supported promotion and task facets otherwise match the inspected bounded contract and substantive tests. This assessment does not remove the title defect.

BDD dispatches the twelve actual observable PD scenarios to selected substantive unit contracts and refuses zero-test passes; it is not browser or runtime coverage. The native oracle independently executes pinned Logseq semantic property commands and compares mapped user UUID/text/body-page/reference sets at five stages. Registry names/classes, fields, calendar/naming/promotion and new task product rules remain qualified extensions. Existing fixture/test-double compatible:false qualifications are untouched.

## Lifecycle and integrity assessment

All six implementation/readiness tasks are checked, but the mandatory completion criterion fails because the current namespace contract is violated. The implementer's OpenSpec Verify PASS is therefore superseded for acceptance by this independent finding. No lifecycle guard is waived.

Original missing-API RED is correctly preserved as capability/setup failure, not behavioral evidence. Actual initial root-placement and two appended boundary regression RED logs are retained; the original unit assertions are unchanged. Original fresh PRE and actual machine PRE preceded initial implementation. The later bounded fresh review fingerprints eighty current artifacts after the two in-scope repairs; it does not falsely claim those repairs were made after that review. Early machine PRE failed on a stale unit hash, control was restored, no subsequent production edit occurred, and renewed actual PRE PASS followed the completed review before VERIFICATION. The read-only verify start window is disclosed and does not substitute for authorization.

Immutable snapshots capture current planning, control, tasks, own OpenSpec verification and readiness artifacts, equal to live files at issuance. Source/tests and unchanged historical evidence are fingerprinted directly. Reports and expected values were not rewritten to manufacture PASS. Machine POST/archive remain blocked; the successor requires its separately reviewed handoff even after eventual domain closure.
