# RED / GREEN and visual review

Fresh PRE and actual machine PRE passed before tests/production. browser-red.log records the observed defect: guide center351.5px, triangle center357.5px, exactly6px right of the axis. The smallest real-browser regression failed before the CSS edit.

The sole production change is footer left padding8px→2px. Triangle geometry/rotation/hit area, vertical placement, guide offset, text/metadata sizing and timestamps are unchanged. The existing >=8px marker inset expectation was explicitly superseded by the product decision; it now checks containment plus actual marker/child-guide center equality, as planned before PRE. No tolerance was loosened to obtain PASS.

browser-green.log records2 PASS: new axis regression plus existing native descendant behavior. The regression exercises three parent depths plus a leaf, reading/editing, open/closed with Space/Enter, shown menu, preserved editor DOM and timestamp labels, manual text resizing and zoom1/1.3. Full graph snapshot equality proves these presentation interactions did not write graph content or metadata.

Viewed browser/descendant-axis-1.png and browser/descendant-axis-1.3.png: triangles visibly sit on their corresponding child-level guide axes. Prior footer dates/height and text indentation remain intact.
