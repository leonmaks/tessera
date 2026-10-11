# Implementation run — add-editor-menu §4 defect repair (2026-10-11)

Transcript record for the menu-lifetime repair (tasks §4), booked as run evidence per PRE
advisory 4. All commands executed on this host on 2026-10-11 against the branch tree.

## Red baseline (before any production edit of §4)

- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **2 failed / 8 passed** (retries included):
  - red: «клик на другой элемент убирает МР» — `.rich-toolbar` stayed count 1 after clicking the
    page search field with МР shown (operator items 3–4);
  - red: re-entry test stalled at the same first assertion (operator item 5 upstream of the same
    root cause);
  - the guard scenario «using the menu buttons does not end the pass» was vacuously green
    pre-fix by design;
  - all seven M1–M7 pins stayed green.

## Green runs (after apps/web/src/main.tsx repair)

- `pnpm typecheck` → exit 0.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **10 passed** (all lifetime pins green).
- `pnpm test:e2e tests/e2e/block-view-formatting.spec.ts tests/e2e/rich-save-boundary.spec.ts
  tests/e2e/session-restore.spec.ts` → **13 passed** (standing toolbar-driving suites).
- `pnpm build:web` → exit 0 (186 modules; chunk-size warning pre-existing).
- `pnpm test:e2e` (full chain, fresh vite server on 4180, fresh sqlite graph) →
  **111 passed / 1 skipped** (skip = the pre-existing backlink-panel test).
- `pnpm exec openspec validate --all --strict` → initially **23 passed / 1 failed**: the MAIN
  `openspec/specs/editor-ui/spec.md` failed under `--strict` with two RFC-2119 warnings
  introduced by the previous sync commit 894c3e0 (requirements 31/32 without SHALL/MUST). After
  the scoped word-level SHALL repair (task 4.6): **24 passed / 0 failed (24 items)**.
- `pnpm check:phase-gate` (audit) → **GATE_STATUS: PASS** after the operator-directed handoff
  (was FAIL before it with ~90 scope-drift findings predating this carrier).
- `pnpm test` (vitest) → **416 passed / 2 failed**, both outside this carrier:
  - `tests/parity/parser-references.test.ts` — `UPSTREAM_PARSER_ORACLE_MISSING`, the carried
    Phase 03 environment blocker (red before and after);
  - `tests/unit/phase-quality-gate.test.ts` «passes the locked handoff audit…» — 60 s load
    timeout under parallel execution; standalone rerun → **16 passed / 16**.
- `pnpm phase:pre` → **GATE_STATUS: PASS** (over the machine-hashed pre report, 9 artifacts).
- `node scripts/phase-quality-gate.mjs --audit` at VERIFICATION → recorded after POST booking.

## Review passes

1. Fresh read-only assessor pass (full coverage: spec/design/tasks/code/tests/scope): PASS,
   mustFix none, four advisories (booked verbatim in pre-implementation-gate.json
   openNiceToHaveItems).
2. Fresh read-only confirmation pass over the scoped SHALL repair: PASS, no findings.

# Second iteration — МР as an integral element of the block (2026-10-11)

## Red baseline (before any §5 production edit)

- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **3 failed / 10 passed**, exactly the three new
  pins: integral-element (`.rich-block-wrap--menu` absent — null state), menu-row press ended the
  pass via relatedTarget-null blur, Escape inert. All ten earlier pins stayed green.

## Green runs (after the M10 implementation)

- `pnpm typecheck` → exit 0.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **13 passed** (first attempt 12/13 exposed the
  TipTap mount level: the contenteditable surface is not a direct child of the wrap, so the
  child-combinator rule missed it — replaced with a descendant `:focus` variant plus a wrap-level
  background that hides the seam at any mount depth).
- `pnpm test:e2e block-view-formatting + rich-save-boundary + session-restore` → **13 passed**.
- `pnpm build:web` → exit 0.
- `pnpm test:e2e` (full chain, fresh servers) → **114 passed / 1 skipped** (same pre-existing skip).

## POST round 1 (fresh read-only review, 2026-10-11) — honest FAIL, repaired

Verdict FAIL, two mustFix:

1. `pnpm exec openspec validate --all --strict` red for these bytes: the ADDED requirement
   «The shown menu is an integral element of the edited block» carried no SHALL/MUST —
   measured **23 passed / 1 failed** (24 items), the sole failure being exactly that warning;
   the same machine-validation class the predecessor repaired in task 4.6.
2. Booked claims «strict OpenSpec validation green» (the «Verification flip 2» control-record
   paragraph and the ticked tasks §5.5) were false for the tree at review time.

Advisories (non-blocking, booked verbatim into the POST report's openNiceToHaveItems):
(1) proposal.md not updated for the second iteration; (2) the toolbar row is aria-readable but
its buttons are not arrow-key navigable (no roving tabindex); (3) Escape during active IME
composition closes the menu.

Repairs inside the permitted boundaries (task 4.6 word-level precedent): SHALL woven into the
requirement description (zero semantic change); the control-record paragraph rewritten to the
honest chronology; tasks §5.5 un-ticked until the cycle closes; proposal.md gained the
second-iteration bullet. Re-measured `pnpm exec openspec validate --all --strict` →
**24 passed / 0 failed** (only the pre-existing >500-character INFO notes). A confirming fresh
read-only POST round 2 over the repaired bytes and the machine-hashed re-booking of both gate
reports follow.

# Third iteration — МР as an inset row beneath the block's corners (2026-10-11)

Operator directive with five numeric edits: the panel's top offset from the block's top = corner
radius + one contour width; panel width = block width minus twice the contour width; horizontal
centering; all four panel corners square; the first text line shifts down by that same offset on
top of the standing push-down contract; everything else unchanged. Reference frame settled with
the operator at planning (ask_user_question): «впритык к контуру» — the panel fits the interior
between the contour lines, so the wrap's border box carries `width: 100%` flush and the top
inset is the block radius below the contour's inner edge.

## Red baseline (before any M11 production edit)

- Delta planning booked first: amended delta-spec requirements (flow geometry + integral
  element), design M11, tasks §6, control-record flip to IMPLEMENTATION.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **2 failed / 11 passed**, exactly the two
  rewritten pins whose mechanisms changed: geometry (measured menu.top − wrap.top was 0, needed
  5 — the panel sat flush against the inner contour edge at the very top) and integral-element
  (all four menu radii were 5px, required 0). The M5 push-down pin stayed green pre-fix by
  design: its expectation is dynamic (menu height + the measured inset), which degenerates to
  the old height-only contract while the inset is still 0 — the same vacuously-green-at-baseline
  pattern as the §4 button-guard pin; it becomes load-bearing the moment the inset appears.

## Green runs (after the M11 CSS edit and one test-helper fix)

- First green attempt 12/13: the failing case was the test harness itself — the rectOf helper
  did not return left/right fields, so the new flush-edge assertions received NaN; the helper
  gained the two fields. No production change was involved in that repair.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **13 passed**.
- `pnpm test:e2e block-view-formatting + rich-save-boundary + session-restore` → **13 passed**.
- `pnpm typecheck` → exit 0.
- `pnpm build:web` → exit 0 (186 modules; chunk-size warning pre-existing).
- `pnpm test:e2e` (full chain, fresh servers) → **114 passed / 1 skipped** (same pre-existing
  backlink-panel skip).
- `pnpm exec openspec validate --all --strict` → **24 passed / 0 failed** (only the
  pre-existing >500-character INFO notes).

# Fourth iteration — the contour is never painted over (operator defect report 2026-10-11)

Operator observation: with МР shown (Ctrl+Shift+P) the block's contour stayed visible only down
to the panel's bottom edge and disappeared beneath it. Root cause verified on the committed bytes
before any edit: since the second iteration (commit 1ee9f68, carried through M11 verbatim — no
transparent rule ever shipped on this branch) the surface's own 1px editing outline was silenced
by recoloring it to the page background, and the surface spans the wrap's full interior (no
padding), so on every coincident edge — both sides beneath the menu row and the whole bottom —
that near-white stripe painted over the wrap's sage contour (a descendant's outline paints above
its ancestor's at identical geometry); only the top band above the surface's box survived. The
§5/§6 integral pin enshrined the violation by asserting the computed color
(`surfaceOutlineColor === BACKGROUND`) instead of the delta-spec scenario's «no longer paints its
own contour».

## Deltas booked first

- Delta-spec scenario «One contour wraps the menu and the text» clarified: the surface paints no
  outline of its own (computed outline-style none — not an outline merely repainted into the
  background color).
- design M12; tasks §7; control-record flip to IMPLEMENTATION (then VERIFICATION after §6-style
  measurements).

## Red baseline (before any M12 production edit)

- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **1 failed / 12 passed**: the strengthened
  integral pin measured surfaceOutlineStyle «solid» against required «none» (the surviving 1px
  background-colored stripe). All other pins untouched and green.

## Green runs (after the one-line CSS fix)

- `apps/web/src/style.css`: `.rich-block-wrap--menu .rich-block:focus{outline-color:#fafbf8}` →
  `.rich-block-wrap--menu .rich-block{outline:none}` (selector drops :focus deliberately: equal
  (0,2,0) specificity at a later source position outranks `.rich-block:focus`, and the base
  view-mode stripe is silenced in any instant too).
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **13 passed**.
- `pnpm test:e2e block-view-formatting + rich-save-boundary + session-restore` → **13 passed**.
- `pnpm typecheck` → exit 0.
- `pnpm build:web` → exit 0 (186 modules; chunk-size warning pre-existing).
- `pnpm test:e2e` (full chain, fresh servers) → **114 passed / 1 skipped** (same pre-existing
  backlink-panel skip).
- `pnpm exec openspec validate --all --strict` → **24 passed / 0 failed** (only the
  pre-existing >500-character INFO notes); re-measured again after the round-1 narrative repair.

## POST round 1 (fresh read-only review) — honest FAIL, repaired

Verdict FAIL, single mustFix (truthfulness): the root-cause histories written into design M12
and the control-record flip paragraph attributed the opaque background-recolor to M11 and claimed
an iteration-2 transparent silencing that no committed byte ever contained. The reviewer verified
against git bytes directly (`git show 1ee9f68:apps/web/src/style.css` line 148 introduces
`.rich-block-wrap--menu .rich-block:focus{outline-color:#fafbf8}`; 5a32aca carries it verbatim;
fa49551 has no `rich-block-wrap--menu` rules at all): the recolor shipped with the second
iteration, the pixel loss was latent since then under the same coincident-edge geometry, and the
already-committed M10 sentence («silenced (`outline-color:transparent`)») misdescribed its own
commit's bytes. Mechanism, fix, strengthened pin and every machine measurement were confirmed
correct firsthand (validate 24/0, audit PASS recomputed independently).

Repairs inside the permitted boundaries (production CSS and the test untouched): design M12's
history paragraph rewritten as «Historical correction (POST round 1…)» to the git-verified
chronology; M10's parenthetical corrected in place with a dated marker; the flip paragraph's
root-cause sentence corrected; the FAIL narrated in CURRENT_PHASE.md per the
harden-review-tier-2-eligibility precedent. Re-measured strict validation: **24 passed /
0 failed**.

## POST round 2 (confirming fresh read-only review) — PASS

VERDICT PASS, mustFix none. The reviewer independently replayed the chronology from git blobs,
re-ran strict validation (24/0) and the audit (GATE_STATUS: PASS), rebuilt the red-baseline
arithmetic from bytes (old bytes + the new pin mechanically yield exactly 1 failed / 12 passed),
and confirmed cascade soundness including the expanded-overlay path. Advisories, resolved at
booking: (1) tasks §7 wording now names the true chronology («shipped 1ee9f68 by the second
iteration, carried through M11 verbatim»); (2) M12 keeps the original sentence with the closing
«Historical correction» paragraph carrying authority — the same disclosed pattern as M10, judged
sufficient; (3) booking disclosures (ticks after review, both gate reports re-booked with machine
hashes, round-1 FAIL narrated in the control record rather than archived as a separate file)
judged sufficient.

# Fifth iteration — focus survives application switches (operator directive 2026-10-11)

The operator fixed the focus design rules for the application and for МР: in-app navigation moves
the focus styles; switching to another application changes nothing inside the app — the pass, МР
and the edited block's focus styles included; returning restores focus to the last logical
element while it is still available and not taken by another control; the Electron developer
tools count as another application. This overturns the carried iteration-1 advisory that read
Alt+Tab/window deactivation as pass-ending. Deltas booked before any production edit: new
delta-spec requirement «Focus survives application switches and follows in-app navigation» (three
scenarios), design M13, proposal bullet, tasks §8, control-record flip to IMPLEMENTATION.

## Red baseline (before any M13 production edit)

- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **2 failed / 13 passed**, exactly the two new
  pins: the superseded `endPassOnOutsideBlur` (HEAD e81e66a) ended the pass on the null-target
  blur of a window deactivation (МР unmounted, toolbar count fell to 0), and no window-focus
  restore existed. All thirteen earlier pins stayed green.

## Green runs (after the main.tsx repair)

- `apps/web/src/main.tsx`: `endPassOnOutsideBlur` tolerates a null relatedTarget (only a real
  outside element ends the pass — the §4 click-away pin guards this negative); a window-focus
  restore effect (registered while the block owns the active pass) refocuses the edited surface
  with preventScroll when the holder is body/documentElement/null and never steals focus from
  another element.
- `pnpm test:e2e tests/e2e/editor-menu.spec.ts` → **15 passed** (two new pins green).
- `pnpm test:e2e block-view-formatting + rich-save-boundary + session-restore` → **13 passed**.
- `pnpm typecheck` → exit 0.
- `pnpm build:web` → exit 0 (186 modules; new JS hash — the production edit entered the bundle;
  chunk-size warning pre-existing).
- `pnpm test:e2e` (full chain, fresh servers) → **116 passed / 1 skipped** (same pre-existing
  backlink-panel skip).
- `pnpm exec openspec validate --all --strict` → **24 passed / 0 failed** (only the
  pre-existing >500-character INFO notes).

## POST review (fresh read-only) — PASS

VERDICT PASS, mustFix none. The reviewer verified the diff byte-by-byte (+23/−1 in main.tsx,
two new tests only elsewhere), mechanically reasoned the red baseline out of the HEAD bytes
(null target ⇒ old handler called onEndPass ⇒ toolbar count 0), recomputed strict validation
(24/0), the audit (GATE_STATUS: PASS) and typecheck (exit 0) itself, checked the new requirement
for contradiction against the standing lifetime requirement («focus leaves… for an element
outside that block» — a targetless loss does not match its letter; the new bytes are closer to
its literal text), confirmed the historical advisory citation against the booked evidence files,
and validated the arithmetic of every recorded run. Five non-blocking advisories, resolved at
booking: (1) design M13's mechanism wording widened from «deactivation only» to any targetless
blur, per the requirement's own «a focus loss that carries no new in-application target»; (2) the
booking-time present tense lowered to past for the superseded bytes (this preamble and the
control-record flip paragraph); (3) the never-stolen AND-branch of the returning scenario stays
without its own executable pin (any real outward focus move during an open pass ends the pass and
tears down the listener, so the guard is reachable only in contrived states) — judged acceptable,
disclosed here; (4) a focused non-HTMLElement holder (theoretical SVG) would be overwritten by
the restore — no focusable SVG exists in today's UI, cosmetic, disclosed; (5) the first new
test's surfaceFocused assertion weakly discriminates the synthetic event — informational; the
body-level focus drop is covered by the second new test's programmatic blur. The OS-level switch
itself (real Alt+Tab, real DevTools toggle) stays with the operator's hands-on verification per
the standing practice that his live observation outranks the harness.
