# Design

Only the compact workspace uses the wheel handoff. Its portal is under the document body, outside the owning pane, so the existing browser scroll chain cannot continue into that pane. Register one non-passive wheel listener on the live form while it has a compact workspace. Use the current owner pane and the scroll offset captured on opening. Remove the listener on close, mode change, or unmount.

Keep the browser's internal form scrolling while there is room in the direction of the wheel. The next downward wheel event at the lower end goes to the owning pane. On reversal, if the pane is farther down than when the form opened, route upward wheel input to the pane up to that opening offset. When the form is back at its opening position, further upward wheel input within its body scrolls its contents. The compact form header and footer can also forward wheel input to the pane when it is this part of the workspace that needs to scroll. Once the pointer is over the document because the panel scrolled away, the pane's ordinary scrolling applies.

Limit the adapter to cancelable, predominantly vertical wheel input. Respect zoom, line and page deltas, and browser modifier gestures. Keep the existing scroll event, layout, focus, and Escape handlers in charge of their respective effects. The adapter does not touch graph, data, or selection.

Phase 07 handoff scope is one overlay implementation and new focused test/BDD files. The preceding panel-space archive is read-only. Verify the wheel failure before production changes, then test compact and ordinary size behavior in the desktop app, the required verification and parity commands, and a fresh POST audit before archive.
