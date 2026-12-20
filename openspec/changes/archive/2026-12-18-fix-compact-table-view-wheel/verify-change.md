# Verification of compact table wheel navigation

The compact settings form is portaled to the window body. The browser has no ancestor path from that form to the editor pane. The listener now forwards vertical wheel input to the current owning pane at the end of the form. It returns the pane to the opening offset on reversal and then allows the form to scroll up. Ordinary settings keep their native scroll behavior.

- TVW01 reproduced the defect in the old Electron build. The form reached its lower boundary but the pane stayed at 165 px rather than moving to 318 px. The native regression, before and after reports, and failed trace retain the observation.
- TVW01 passed in the rebuilt Electron app with a 760×190 client area. Wheel down, reverse wheel, and upward form scroll used a fixed pointer. Both Escape paths passed and the test compares graph snapshots. Screenshots are from that passing run.
- TVW02 passed with overflowing settings in a 435 px client area. Further wheel input over the form did not change the document's offset.
- Both BDD cases call these native Electron scenarios. The temporary reserve and focus restoration continue through the existing presentation lifecycle. The wheel handler only updates the owning pane's scroll position.
