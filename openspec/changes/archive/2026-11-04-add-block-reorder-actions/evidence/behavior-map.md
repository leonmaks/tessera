# Behavior and evidence mapping

| Requirement / scenario | Implementation | Permanent checks |
| --- | --- | --- |
| Menu offers adjacent sibling reorder / BR01 | block-actions.ts shared descriptors, block-actions-menu.tsx disabled state and action attributes; style.css semantic group separators | block-reorder-actions.test.ts exact labels/hints; block-reorder-actions.spec.ts BR01; inherited BA01 count10 and new hints |
| Complete same-parent subtree / BR02 | planBlockAction returns one existing semantic block.move before/after adjacent sibling; existing task/flush/focus/history path unchanged | unit planner, 200-run forest property, BR01 undo/collapse and BR02 mounted rich editor/caret, actual desktop keyboard smoke |
| Boundaries and ownership / BR03 | immutable snapshot index positions and canMoveUp/canMoveDown, explicit root validation | unit no-ops for boundary/deleted/foreign/root-external and forest property; BR03 nested single child and canonical owned-field move/no-op |
| Exact physical Alt arrows / BR04 | resolveBlockShortcut uses event.code plus exact modifier guards | unit and 200-run arbitrary-character property; BR04 actual AltShift insertion, Cyrillic synthetic AltDown, form/IME/extra-modifier/repeat isolation |
| Rejected reorder and Retry / BR05 | existing task flush, semantic command and menu running/error/retry path reused | BR05 dirty bold document flushed before rejected move, authoritative unchanged order, keyboard Retry restores moved-block focus |

New Vitest tests: 4 unit and 2 property; property seed20261018 with200 runs each. New browser tests: BR01–BR05. BDD feature executes these same five real browser scenarios, rather than a separate simulation.

Acceptance evidence: focused.log 5files/14tests; verify-acceptance.log full167files/687tests and boundaries/spec/audit/typecheck; browser-acceptance.log44tests; bdd-acceptance.log1scenario/3steps and bdd-browser.log5tests; parity-acceptance.log unchanged22files/42tests; strict-acceptance.log50items; build-acceptance.log; desktop-smoke.log and desktop-smoke.json; inherited-audit.json164hashes unchanged.

Both final desktop screenshots were inspected directly. Normal menu shows10 readable labels and hints with coherent groups; 320px/1.4zoom menu is clamped and scrollable, and keyboard Home/End reach its endpoints. The built smoke uses only an isolated temporary profile and local tessera://app; no renderer error or external HTTP request. The normal user's open profile/window and drafts are untouched.

Parity retains existing pinned-oracle/fixture provenance, including explicitly labelled test-double evidence. No new executable upstream UI parity is claimed for these operator-requested shortcuts. Upstream baseline, worker/domain/contracts, seeds, fixtures and previous evidence remain unchanged. The only audit correction is documented in audit-empty-launch-log.md; its first failure is retained, and exact SHA256 comparison remains mandatory.
