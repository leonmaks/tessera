# Implementation evidence notes

PRE admission preceded production edits. `pre-initial-pass.json` and the original machine PRE log remain immutable; the later bookkeeping review explicitly preserves that ordering. None of the running verification commands represents POST approval.

## Fixture corrections, not changed product contracts

- Existing page-creation fixtures now enter Knowledge Base before using its creation field; Today fixtures enter Journal before using its calendar. Namespace, content, identity, save and caret assertions are retained.
- Old pointer geometry assertions measure `sidebar.x + sidebar.width`: the left edge is now the activity bar boundary. Calendar-capacity drag targets include the 48 layout-pixel rail. Width caps and calendar minimum assertions remain unchanged.
- New WS28 waits for the already-required sidebar width animation to settle before comparing the remembered 400px width.
- New hover fixture initially expected `col-resize`; the established contract and shipped CSS specify `ew-resize`. The corrected assertion preserves that existing cursor, exact sage color and fade timing.
- New cold-Settings fixture removes workspace preferences in an initialization script on the next document. Removing the key just before reload was overwritten by the required synchronous pagehide persistence.
- New WS23 originally filled only 90 lines through contenteditable `fill`. Diagnostic HTML showed Unicode paragraph separators and only 63px available scroll, insufficient for its 500px scroll setup. The fixture now supplies 300 lines; the nontrivial scroll-position equality and no-editor-focus assertions are unchanged. Diagnostic output is retained in `repair-layout1.log`.
- Desktop trust historically ignores URL fragments while rejecting queries. A newly authored negative case mistakenly contradicted that policy; it now explicitly asserts the historical fragment behavior. Route parsing still rejects a fragment as part of a path.

## Real regressions repaired

- Narrow navigation intercepted the maximized block's exit. The maximized editor now paints above the navigator/rail and below menus.
- Session recovery compared against the initial, not-yet-loaded page projection. It now resolves the committed address against the loaded authoritative snapshot, restoring drafts and existing selection/max/scroll only for that same page.

## Upstream evidence

## Independent review repairs

The interim read-only review found five concrete defects. Held saves now retain the draft in the existing session carrier until acknowledgement; new input is removed only by matching identity. Leave rechecks composition after asynchronous saves. Cancelled Back traversal and failed traversal retry reconcile the browser address/history index with committed context. Search reveals the overlay independently of desktop visibility. Untouched activated blocks coalesce against authoritative canonical content. Permanent browser tests and randomized actual-router history tests cover these paths; `red-review-save-history.log` contains three genuine behavioral failures and `red-review-ime-search.log` contains the Search failure. The late-composition fixture already passed before its defensive implementation repair and is not relabeled RED.

Available Projects fixtures render both regions from the same validated immutable projection; context includes canonical page/block identity and stale generation results are suppressed. Property tests include rejected saves/retries, last-destination ordering, provider completion permutations and actual router/history traversal. WS17 now uses an existing editable UUID; the empty-parent transition fixture actually creates a parent with a child.

The retained opaque-list browser regression exposed an empty nested paragraph without inline `content`. A permanent unit RED and fresh bounded PRE preceded a render-only fallback. `green-opaque-render.log` and `green-opaque-browser.log` pass without modifying opaque payloads. See the separately documented generated-screenshot incident; those two historical primary images are not claimed preserved.

## Upstream execution details

The new canonical navigation fixture executes the pinned DB oracle independently, creates the same page/block fixture with canonical UUIDs and compares content before/after read-only view changes. Tessera section URLs are a product extension; this test does not claim upstream has those URLs. The candidate additionally verifies all graph facts remain unchanged.

The first oracle attempts failed in runtime setup (external script classpath, then unsupported configuration setup). The supported namespace entrypoint with an explicit classpath passed. No upstream baseline, reference implementation or expected canonical values were changed.
