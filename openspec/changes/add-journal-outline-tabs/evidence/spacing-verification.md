# Journal row spacing

The operator measured installed Logseq 0.10.15 and the running Tessera through their inspectors. Logseq had 31 CSS px from start to start of neighboring one-line rows, including a 31 px row and zero external margin. Tessera had 37 px rows and a 4 px lower margin, giving a 41 px step. Both had 24 px text lines and a 31 px shift for each nesting level.

The compact journal layout gives an automatic row a 30 px text surface and a 1 px lower boundary with no external margin. The text line has 3 px padding on either side. The renderer measures the actual first line and retains larger content geometry, user-selected fixed heights and automatic expansion while editing. The gutter and resize control are independent of text size and nesting.

The browser regression covers note, meeting and task at the root and a nested level in reading and editing, including the first child after its parent. It compares actual row and text geometry, keeps the normal font line unchanged, and checks that inspection and editing without changes do not advance the revision. The original component and browser failures are recorded in `spacing-unit-red.txt` and `spacing-browser-red.txt`.

The focused checks passed 17 unit tests and the six-block browser scenario. The desktop build passed four Electron scenarios for ordinary-page compatibility, journal tabs, keyboard navigation and caret position. The operator's window was closed normally and reopened in the same profile at 13:11 local time.

The installed Logseq measurement supplies the product target for vertical layout. The pinned parity suite retains existing upstream scenarios and remains separate from the candidate's geometry measurements.

The broad browser run passed 23 of 24 cases. Its width and zoom case expected the old ten pixels of vertical padding after applying a font override. The assertion now measures the line height and actual computed padding while keeping its original tolerance and its independent overflow and tall-content checks. The case is rerun in `spacing-regression-recheck.txt` against the same production build.

The corrected case passed without a retry. The two BDD scenarios and all 50 pinned parity cases passed. The scope audit verified 101743 inherited paths outside the authorized implementation and process scope.

The initial `pnpm verify` passed 1057 out of 1058 tests. The unchanged graph composition property exceeded its 5000 ms limit. The focused rerun also timed out. The fixture uses 50 cases with seed 20261014 and has no renderer dependency. The test, graph code and fixture are outside this change and matched the inherited scope hashes. A separate full run is recorded in `spacing-verify-clean.txt`. It keeps the original timeout, seed and test count and runs without concurrent test commands, with the test launcher at AboveNormal scheduling priority on this host.
