# Journal outline and tabs

| Area | Evidence |
| --- | --- |
| Completeness | Three added requirements and five scenarios. The active task list and machine records track PRE and POST separately. |
| Correctness | All behavior uses the shared web and Electron renderer. The tests below exercise both the visual controls and the persisted graph. |
| Coherence | The journal-day branch supplies the menu and the gutter. Ordinary pages and event fields retain their existing controls. The existing client receives semantic commands. |

## Requirement mapping

1. Parent and leaf interaction uses `apps/web/src/basic-block-view.tsx:6–12`, `journal-outline.css:18–48` and the level guides in `main.tsx:1509–1522`. The basic journal browser suite covers reading, editing, nested markers, layout, zoom and keyboard disclosure. `tests/parity/journal-outline.test.ts` checks a normalized fixture from the pinned renderer. This fixture is independent of the executable native tests.
2. Caret ancestry uses `journal-outline.ts:1–19`, `journal-gutter.tsx:6–58` and `main.tsx:393–401`. The geometry and parent order have deterministic and generated tests in `tests/unit/journal-outline.test.ts`. The Playwright case at `tests/e2e/journal-outline-tabs.spec.ts:20` checks hover, switching text, clipping, restoration and graph revision. The blue route and ticks come from the approved example.
3. Single entry editing uses `main.tsx:291–351,1498–1525` and `journal-tabs.tsx:4–44`. The case at `journal-outline-tabs.spec.ts:55` checks single-row focus, persisted content and returning to the same UUID. The basic journal suite covers committed timestamps.
4. Switching and closing uses the existing acknowledged leave queue in `main.tsx:1100–1150`. Cases at `journal-outline-tabs.spec.ts:89,115` cover day navigation, retained block tabs, closing, failed writes and retry. The per-window tab list stores identifiers and reads labels from the latest snapshot.
5. Type selection and metadata use `block-actions-menu.tsx:28–65` and `main.tsx:1625–1630`. The menu, block-type, meeting, and time-input browser suites cover all kinds, keyboard use, drafts, undo, validation, rejection and browser-worker persistence. The Electron journal table test covers restart, sort, undo and stale drafts.

## Scope and reproducibility

Only journal-day note, meeting and task blocks use the changed presentation. Existing typography and resize behavior remain in place. The approved visual geometry applies to the outline and route. Date labels on tabs remain ISO independent of the document heading preference. No new persistence format or upstream baseline change.

The initial menu suite had two failed checks. One measured the old hidden dropdown instead of the visible bullet. The other seeded a new graph revision after the renderer had loaded. The recheck measures the 31px step between actual bullets and reads the seeded revision before testing validation. The separate parity run uses one Vitest worker, as in the repository verification script. Test timeouts, tolerances and upstream fixtures are unchanged.

The additional keyboard case reproduced lost focus after changing the type with the keyboard. Disabling the select during a write moved focus to the document body. The control now restores focus if the menu is still open and the user has not moved to another target. The test explicitly checks focus before Escape. See `bdd-focus.txt`.

The first standalone parity run overlapped server reloads and hit startup timeouts. The later full run in `verify-final.txt` overlapped browser tests and failed at the five-second wait for the top bar on an ordinary page, before exercising the comparison. See `parity-final.txt` for the serial suite and `verify-isolated.txt` for a full run without a second Vite test server. No timeouts or reference behaviors were adjusted.

The desktop tests use temporary profiles for pages, journals and events. See `electron-done.txt`. The current scope audit compares the inherited inventory with its original SHA-256 values, including the pinned upstream baseline. Generated screenshots are stored with this change or in test output.

The ordinary-page comparison passed in `verify-isolated.txt`. A separate graph worker test, `tests/unit/editor-authority.test.ts:8`, timed out at 5339ms with the 5000ms default in that run. It passed together with the other four focused cases in 757ms total in `authority-focused.txt`. The full rerun is recorded in `verify-complete.txt` with the original settings.
