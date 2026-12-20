# Focused failure repair

The first implementation's stored blank-break attributes changed the literal markup used by the existing persistent-versus-decorative break unit test. Preserve the old break markup. A row-level address supplies the same structural identity and the pointer hit can find the blank break and its offset within that row.

The first browser attempt also exposed a fixture error. Chromium's Playwright bounding box for a zero-width break reported an earlier vertical position than its live DOM rectangle. The physical-hit diagnosis records both geometries and the resulting earlier editor selection. The test now clicks the break's actual DOM rectangle. Its expected canonical insertion and graph invariants are unchanged. Re-run the corrected geometry with and without the row handoff.

The repair stays within the original approved paths. Capture the first production attempt's exact source preimages and obtain fresh PRE before changing production again.
