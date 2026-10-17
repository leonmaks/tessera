# Follow-up RED / GREEN

Operator delta: menu bottom rule rgb(220,228,215), journal descendant triangle down hidden/up revealed. Previous checkpoint preserved in checkpoint-1; baseline unchanged.

Fresh PRE and actual machine PRE passed before follow-up tests and CSS. The first browser invocation could not launch Edge within the sandbox (no application assertions executed); its unedited log is followup-browser-sandbox-launch-failure.log. Repeating the same command outside the sandbox produced genuine RED in all three checks: no rotatable descendant glyph, and both ordinary/journal menu rules still rgb(89,122,97). See followup-browser-red.log. Typecheck passed before CSS.

The only production delta is CSS: scoped bottom-rule color and one11px currentColor triangle rotated90/270 inside the existing summary. Native details/summary activation and aria state are retained; UA marker is hidden to avoid duplicates. No JS/runtime/domain edits.

The same three checks passed without changing assertions after production CSS (followup-browser-green.log). Existing descendant fixture covers nested parent/child/leaf, click/Enter/Space in read/edit, unchanged shape/position, no leaf marker, content indicators, same editor identity and full snapshot equality. Existing ordinary/journal tests retain menu height/top/sticky/focus checks. Visual review of descendants-hidden-down.png, descendants-visible-up.png and descendants-editing-up.png confirms requested directions, bottom slot, unchanged text indicator and pale menu rule.

The planning audit initially rejected invalid control status PLAN; it was repaired to the gate's PLANNING enum before the fresh final PRE. The failed log is preserved. No expectation, tolerance, fixture or baseline was relaxed.
