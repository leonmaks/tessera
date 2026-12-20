# TDD: rich-editor-section-19

BDD: `bdd/rich-section-insertion.feature` is mirrored in `tests/bdd/features/rich-section-insertion.feature`. Run the tagged real-browser scenarios; each saves and reads the authoritative canonical document. The old unavailable case now names its actual title target; its assertion and setup stay the same.

| Scenario | Independent evidence |
| --- | --- |
| RES19-01 body, depth and live target | Real ProseMirror selection at depths 1–3, one marked heading split, exact page/journal/event canonical saves, fixed-seed fast-check (20261106; 200 cases, depths 1–6). BDD moves the caret while the same menu is open and changes editing passes between two blocks on one page without replacing the renderer. |
| RES19-02 row edges | Real ProseMirror and Chromium at start, end, empty heading and between two hard breaks; inspect attributes, node order, marks and exact continuation. |
| RES19-03 focus, typography and disclosure | Pointer and keyboard menu actions; selection in new unstyled title, plain typing and local open without an open attribute; preserve a saved closed ancestor's local open override; desktop with real Electron. |
| RES19-04 persistence | Immediate editor undo; exactly one semantic save and one revision, retained descendants and graph identity, reload disclosure and shared undo. A held save exposes the empty-title preview before acknowledgement; a focused unit test proves the serializer supplies an empty inline array, never placeholder text. The pinned Logseq worker independently executes plain projection save/undo; candidate uses the actual menu and public commands. Compare normalized graphs, order, transaction counts and exact candidate canonical documents. |
| RES19-05 unavailable and recoverable | No dispatch on title, range, node, list, table; old column and top-level coverage remains. Browser reject/retry and stale-save tests check the authoritative graph. After stale rejection, typing in the retained new title produces a semantic payload containing the exact full nested document, inspected before any further write. |
| RES19-06 blank lines | Chromium native painted caret height (1 px tolerance), logical offset, computed typography and matching Inter 14 toolbar controls at the blank in each direction in the created title/body; no graph revision from navigation. |

RED: `pnpm test packages/editor-ui/src/rich-section-insertion.test.ts --maxWorkers=1` and `pnpm test:e2e tests/e2e/rich-section-insertion.spec.ts --grep 'interior paragraph' --workers=1 --retries=0 --output=test-results/section19-red`. Expected reason: the existing command disallows body insertion and the actual toolbar disables the button there. Keep the failing evidence and run a fresh read-only PRE before modifying production.

Scope: the fourteen exact source paths in `evidence/starting-sources.json`. Only `packages/editor-ui/src/rich-section-extension.ts` and `apps/web/src/main.tsx` are production. All other inherited dirty files are recorded for scope accounting only. No fixture oracle, deadlines, test expectations or tolerances may be weakened to obtain a pass.
