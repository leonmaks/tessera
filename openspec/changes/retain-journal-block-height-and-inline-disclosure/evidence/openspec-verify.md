# Verification: retain-journal-block-height-and-inline-disclosure

| Dimension | Result |
| --- | --- |
| Completeness | 3/3 implementation tasks; 3/3 added requirements implemented |
| Correctness | 8/8 scenarios mapped and covered; no applicable checks skipped |
| Coherence | Approved Phase07 scope and design followed; no graph/schema/API change |

## Requirement and scenario mapping

1. Chosen height persistence: basic-block-presentation.ts validates graph-scoped local preferences and preserves remembered height in transitions; main.tsx restores after graph identity and persists presentation changes. BasicBlockView renders the same height in read/edit. Browser `chosen height and inset...` covers repeated activation/leaving, navigation, reload, double clicks and equal height. Pure/property tests cover arbitrary heights, graph isolation, malformed JSON/version/IDs/modes/heights and denied storage. No content is stored in these preferences.
2. Rounded operable bottom edge: style.css applies all5px corners and an inset5px segment growing from1px gray to3px blue. BasicBlockView owns one shared pointer-capture/keyboard edge in read/edit; pointerdown does not modify remembered height. Browser geometry and hover assertions cover both modes, double-click cycle, keyboard size/Home/End/Enter/Space, pointer cancel/lost capture/window blur and original caret in another pass.
3. Text-end disclosure: basic-block-geometry.ts measures actual visible text ranges and rich-content endpoints; BasicBlockView recomputes on natural child/frame geometry, content, fonts/styles and zoom. Native11px summary marker is pale #94a3b8, points right only for clipping and left only in full editing. Old right-side fold/fullscreen controls are absent from journal rows. Dedicated tests cover short/long/multiline fits/overflow, real endpoint positions, unbounded tall text/main scroll, full-edit return to remembered height, DOM/focus preservation, rich text autosave/rejected-save recovery, current-block keyboard presentation without document normalization, and width/font/zoom changes. Native hierarchy, ordinary pages and inline events retain independent controls and identity.

## Actual validation

- unit-final.log: 2 files / 11 tests PASS (pure property and SSR); final full verify reran them after font repair.
- bdd-final.log: 1 scenario / 3 steps PASS, step executes the complete12-case basic-journal browser suite, retries0, rejects failed/skipped output.
- regressions.log: 33 browser checks PASS, retries0 (ordinary content folding23, browser worker2, day layout4, shared directional icons4).
- verify.log: boundaries PASS,25 capability specs PASS, safe phase gate PASS, strict typecheck PASS,143 files /626 tests PASS.
- parity.log:21 files /41 tests PASS against unchanged pinned corpus. The new visual behavior is an explicit operator decision, not an upstream visual-parity assertion.
- strict-all.log:33 OpenSpec items PASS,0 failures.
- build.log: current desktop build PASS (existing chunk-size advisory only).
- preservation-result.json: all8,334 frozen paths unchanged. Prior uncommitted features, tests, canonical specs and review evidence preserved.
- Live current-build Electron check on existing2026-10-14: live-result.json and live.log PASS; graph revision107 before/after, exact snapshot unchanged. Temporary renderer profile only. Existing user window not closed. Screenshot live-journal-blocks.png visually inspected: inside parent marker, nested indentation/guides, no legacy right buttons, pale inline right marker, uniform rounded hover and blue inset edge. Browser screenshots also inspected after font remeasurement repair.
- CRLF-aware Git whitespace audit PASS; existing repository CRLF retained. No compiler/test/timeouts/parity baselines weakened. Genuine RED and repairs remain documented in tdd.md with original logs.

## Assessment

No critical issues, warnings or suggestions; no applicable checks skipped. All implementation exit checks passed. This is implementer OpenSpec verification, not independent POST approval. Fresh POST and actual machine phase:post remain mandatory. Archive/sync/commit/next phase remain disabled by operator scope.
