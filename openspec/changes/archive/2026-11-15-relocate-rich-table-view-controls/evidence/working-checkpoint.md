# Working checkpoint — implementation ongoing, not acceptance

User authorized complete relocate-rich-table-view-controls implementation with separate handoff/PRE, mandatory tests/gates. No commit or next phase authorized. Initial handoff FAIL preserved, repaired fresh HANDOFF PASS, fresh independent original PRE PASS and actual phase:pre PASS. Later TVP11 same-root replacement defect required scoped preferences dependency promotion; fresh independent PRE_SESSION_REPAIR and actual machine PRE PASS completed. Current CURRENT_PHASE IMPLEMENTATION phase07, baseline14bb4077f89d4c43be28e6ad2ed57914a8799fed, next/archivefalse. Canonical pre-implementation-gate.json is exact supplemental report; original preserved pre-implementation-gate-before-session.json. Reviewer selectedgpt6astra, implementer selectedgpt6.1sol, hiddenvariantsunknown.

## Scope and provenance

Initial inventory70252 dirty paths; original scope20 then handoff-repaired24 then session-repair25. Authoritative scope-session-proposal.json adds apps/web/src/rich-table-view-preferences.ts. Authoritative auditor audit-session-scope-r2.mjs; run before transitions/finalacceptance. It hashes70225 unowned entries with64MiBGit enumeration, checks frozenHEAD, rejects new unowned paths and verifies5 original promotion snapshots in session-repair-r2-manifest.json.originalSnapshots. Other scoped predecessor originals retained handoff/pre snapshots. Historical rootmanifest input paths refer formercurrent bytes; use immutable copies, do not rewrite historical artifacts. Native phasegate defaultbuffer can fail-open changed-list enumeration; own auditor is mandatory, gate source outside scope. No worker/domain/RPC/schema/preferences format production changes.

Supplemental review entry session-repair-r2-manifest.json SHAa5b0aac417ce43d3f0a0398dad5e28db2bbec786a7cb630622d1d52a19a9853a. Original PRE manifestSHAb7a769673ce6c1b67335641b21d2fc2c40bc40fc327345d2c8e7b9e234f04a00. HandoffR3 manifestSHA cbb5e1d7bc8809e64576c85cfa55b0dff6bf65da2fc1c819c84d8af05666d3d3.

## Current implementation

- New apps/web/src/rich-table-view-placement.ts pure geometry: pane intersections, overlay bound formula, short above/right/left/freearea/separate, previous-side stability.
- New rich-table-view-overlay.tsx: pane-clipped portal with data-table-owner-block/index, trigger, one-open-per-pane event, keyboard/mouse close, form focus, IME deferral, short modes, inert pane siblings for separate mode, empty recovery, observers/cleanup, editor bookmark.
- rich-table-view-controls.tsx uses overlay, labelled single section, explicithost getter, pinviewport no longer subtracts panelheight; sessionIdentity getter used to close/drop oldfilterdraft and synchronously guard change/sort before+afterprepare/copy/reveal.
- main.tsx passes mutationHost; same-owner portal exempted in both blur and document capture pointerdown exit paths; named toolbar action opens current view via owner/index trigger.
- rich-table-view-extension.ts replaces two dead summary focus selectors with host CustomEvent tessera:table-focus-controls ordinal.
- prefs sessionIdentity(index) uses WeakMap<Entry,number>+existinglineage, no serializedfields.
- style.css pane overlay styles appended at file start, opaque panel; empty-result minheight44 independent openstate.

## Tests and task progress

Only tasks1.1,1.2,2.1,2.2,2.3 marked complete (5/18). Other work partial; do not prematurely mark done. apply-after-placement.json tracks5/18. UItests new18cases all passed in overlay-focused-all.json stats expected18,skipped/unexpected/flaky0, retries0; rawlog/artifacts sameprefix. This is focused result, not full acceptance.

New unit10 and property1 (seed20261115,numRuns1000) PASS placement-current-green.txt. Initial RED missingmodule retained placement-red.txt. Contract file has real browser graph snapshot/editoridentity check PASS overlay-contract-green-r1.txt and pure preferences identity/knownlocal sort/Undo/replacement/recreate contract PASS session-identity-green.txt. Last typecheck PASS typecheck-session.txt after session guards.

BDD feature copied with TVP: prefix, generic binder executes exact E2E scenario IDs once using unique .tmp directories, retry0, maxFailures1; all15 stepdefinitions exist. bdd-red-native.txt proves TVP01 actualmissingbutton; initial sandboxbrowserlaunch failure bdd-red.txt is NOT behavioralRED. New E2E filename rich-table-view-overlay.spec.ts; seed supports reader fourthargfalse; currently page only. Newdesktop file not yet written. Whole BDD GREEN not yet run.

## Outstanding mandatory work

- Strengthen TVP coverage: multi-table/pane ownership; proper scroll top/bottom positions beyond unitformula; IME and focus clipping; allsupported page/journal/event surfaces, auto/fixed/full, 360/1280×zoom0.5/1/2, touch, nestedclip, software keyboard. Current focused tests are basic examples, not this matrix.
- SupplementalPRE requires actual stale preference action and replacement while asyncprepare pending, plus open-form/draft continuity across knownlocal sort/recognizedUndo and initial undefined→present identity. Pureidentity tests exist; browsercases stillneeded.
- Check trigger visibility on keyboard selection changes before first opening; initial effect can capture undefined editor while reader→editor transition. Add regression before any fix.
- Check table clipped inside fixed/automatic reader: paneclip must prevent controls for nonvisible table. Current measure walks root.parentElement ancestors, not table→root inner clipping ancestors; may miss basic-content-slot. Add realUI regression first.
- Adapt retained tests only approved presentation invocation/section navigation/reopening. Existing source snapshots/collected exact inventories frozen retained-inventory-freeze.json, retained-ui-inventory.json, retained-desktop-inventory.json. All retained assertions, causal schedules, testids, fixtures, seeds, thresholds intact. Only1sourceproduction more added afterinitialPRE, explicitlyapproved.
- Existing stage2 E2E summary/group locators, three unitbrowser files and desktopstage2 need changes. Most stage1tableE2E/desktop have no summary references and mayneednone. BDDstage1/2 bindings canstay ifchildtestcallsunchanged. Existing helper sort/filter/hide should explicitly switchsections; do not Proxy/mockLocators or weaken assertions. Closed-panel stage2 tests inspect live log: new overlay currently only renders log inside openbody, so accessible closed status may need explicit always-present single semantic log (with regression beforefix), while leaving buttoncompact. Root table-owned portal locator works outside blockDOM.
- No desktop implementation/tests, fullverify/nativeparity/retainedperformance/full matrix/POST/archive yet. Run all mandatory commands per tasks/acceptance. Use serial browser processes, zero retries, unique output paths, preservefailedartifacts.

## Failure history / RCA

- Edge launch dies in sandbox; native require_escalated isolated browser commands approved. Do not kill unrelated processes. Get-Process/CIM exploratory native inspection showed pid25864 was an unrelated Playwrighttestserver; NOT killed. All processes preserved.
- Initial typecheck newuseRef noinitialvalue then exactoptional previous type errors fixed; currenttypecheckPASS. One pnpmWindows --grep string with pipe failed commandparsing; use pipe-free regex TVP0[1-3] etc or directnodeargarray.
- Overlay first didnotfind unfilterednative table: data-rich-table-index decoration onlyexists foractiveview. Fixed find through native editor.state rootindex→view.nodeDOM, fallbackreaderDOM. focused-r2failure preserved.
- Next clickclosededitingpass: document pointerdown outsideguard didnotknow same-ownerportal. Added scoped exemption; focused-r4passed3.
- TVP04 newfixture originallydidnotlet table leaveviewport and scrolledwindow notmain. Fixed by60tailparagraphs andscrollactualmain; assertionsunchanged; scroll-r2PASS.
- Tiny-pane test originallyresizedwithtableoffscreen thenexpectedtrigger; nowexplicit table.scrollIntoViewIfNeeded precondition; tiny-pane-r2PASS.
- Recovery test originallylookedinsideblockDOM despiteportal; corrected owner-scoped locator; lifecycle-r2passed3.
- TVP11 same-root replacement actualformpersisted; supplementalPRE+newsessionidfixclosedform. Newlyaddedtest then wronglyexpectedforeigncanonical to overwrite existingrecoverablelocaldraft; corrected to assert canonical4rows ANDlocal20rows remain, preserving existingstalecontract. replacement-green-r2PASS plus reopenedformdraftempty. Do not change existingstalebehavior to satisfy invalidtestassumption.

Current no running exec sessions after focused UI complete. No CUA use. Native browser commands use require_escalated; pureunit/typecheck run default. Python stdout needs PYTHONIOENCODING=utf8 or json.dumps ensure_ascii when inspectingtrace. Use64MiB Gitbuffers. No work was committed or published.
