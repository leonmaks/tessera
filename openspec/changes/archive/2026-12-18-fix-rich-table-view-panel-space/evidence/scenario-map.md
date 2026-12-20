# Scenario verification map

The browser tests below are selected by their scenario identifiers in the native Playwright reports. This map identifies the intended evidence. The reports determine the actual result.

| Requirement | Observable evidence |
| --- | --- |
| TVH01 and TVH05 stable useful size | TVH01 samples at least 150 frames over 2.5 seconds and compares graph history. TVH05 checks ten filter conditions, the invalid operand, and access to Apply. |
| TVH02 full window above the pane | The two TVH02 cases check a zero reserve, unchanged table position, and placement above a pane boundary. |
| TVH03 and TVH04 reversible space | TVH03 compares measured displacement with applied space. TVH04 repeats opening and closing twenty times and compares the original table node and graph. The native DOM contract records semantic commands. |
| TVH06 and TVH07 ownership | The TVH06 replacement and route case checks removal of the stylesheet. TVH07 checks switching in one pane, while the controller contract exercises two panes and cleanup. |
| TVH08 scrolling and new caret | TVH08 scrolls before Escape and checks the remaining context. The TVP10 another-cell case checks the clicked caret and preserved draft. |
| TVH09 pins, typing, sort and Undo | TVH09 checks native typing, pinned dimensions, sorted content and graph Undo. The retained stage 2 suite covers the data behavior. |
| TVH10 persistence and serialization | TVH10 checks canonical document equality, table DOM, and reload. The three desktop cases check an empty table and durable graph across restart. The retained table suites cover clipboard and exports. |
| TVH11 surface matrix | The matrix covers page, journal, and event in reader and editor modes at two widths and three zoom levels. Four journal cases check fixed and full height modes. |
| TVH12 temporary workspace | TVH12 scrolls from the form to the table and back in a 190-pixel viewport, checks stable height, dismisses, and compares graph state. The retained TVP05 test simulates a reduced VisualViewport. |
| TVP01–TVP08 trigger and bounds | The retained browser suite covers hover, keyboard and touch invocation, placement, whole-panel movement, and reachability. |
| TVP09–TVP12 ownership, focus and drafts | The retained browser and contract suites cover pointer transit, switching, focus restoration, popup Escape, IME, replacement and stale actions. |
| TVP13–TVP15 recovery and lifecycle | The retained suites cover zero results, pin dimensions, sorting and Undo, reload and isolated desktop restart. |
