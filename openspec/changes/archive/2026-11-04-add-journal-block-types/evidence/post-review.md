# Independent POST review — add-journal-block-types — FAIL

Reviewer: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable).
Context: /root/block_types_post, separate fresh read-only reviewer. No production, test, control or planning edits were made. Isolated probe scripts used temporary graphs and Edge; all probe browsers and Vite servers were closed in finally blocks. No user content was changed.

## Blocking finding P2: reposition the popover when its content height changes

apps/web/src/basic-block-metadata.tsx:28-38 measures and places the popover only when opened, scrolled or the window is resized. A failed save inserts the error text and increases its height without running placement again. With the summary near the bottom of a 900x800 viewport, the actual component opens at x150,y612,width300,height158. The exact runtime STALE error (`STALE: граф изменился в другой вкладке. Повторите сохранение.`) increases height to194 while y stays612, so its bottom is806, outside the viewport. This violates the approved editor-ui requirement that popovers remain in the viewport, and can partially hide the retry button when saving fails. The probe positions only the trigger in test DOM; it uses the actual application component, semantic commands and a temporary graph. post-review-popup-stale.json and PNG contain measured evidence. A shorter invalid-range error fits by coincidence (bottom792), preserved separately in post-review-popup-probe.json/PNG.

Add a permanent browser regression with the summary near the bottom and failed-save error expansion, then recompute placement on content-size change (for example ResizeObserver). Preserve the draft/error/retry and existing viewport/zoom contracts. Run the repaired regression and appropriate verification again, followed by a new fresh independent POST. This report must not be changed into PASS.

## Reviewed and passing evidence

AGENTS, roadmap, quality/model policy, frozen baseline and active control/plans/specs were read. Relevant main editor, properties, outliner-composition, project domain/runtime and renderer contracts were inspected. The cross-layer addition is explicitly approved in PRE: schema-addressed properties, strict patches/snapshot, authoritative worker merge, zero-structural composition, retained schema, one operation/history entry, meaningful-empty retention. UI drafts are distinct from authority and the existing queue flushes pending text before semantic metadata edits. Kind cycles preserve UUID/text/document/tree and inactive attributes. Existing event-page/project-journal behavior is deliberately unchanged. No raw UI writes, migration, dependency change or weakened old marker test was found.

Existing evidence inspected: genuine runtime RED4 and browser RED; focused12 PASS; repaired integration54 PASS without retries; BDD1scenario/3steps/4browser cases PASS; verify148files643tests PASS; parity22files42tests PASS with operator extension honestly qualified as a candidate invariant; strict OpenSpec42items PASS; build/typecheck/audit/diff PASS. Original marker DOM failure and production-only repair are honestly retained. Reading and narrow-popover screenshots were inspected. Live refresh evidence records the default-note controls in the unchanged normal user graph.

Independently executed pnpm check:phase-gate PASS and the focused unit/property/parity tests7 PASS. These passing checks do not override the observed viewport defect. POST is FAIL; archive and next phase remain disallowed.
