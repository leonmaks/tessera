## Why

In the normal Tessera profile, a text change inside the temporary nested section of the long 2026-10-14 block survived restart, while the local disclosure changed from open/open/closed to the saved closed/closed/open values. The editor can emit an empty paragraph without inline content. The worker fills its canonical empty array before publishing the saved document.

## What Changes

- Compute the local disclosure key from the validated canonical document used by the save boundary.
- Use the same key for reading, editing, draft handoff and restart.
- Keep exact document matching and the existing graph save semantics.

## Impact

Phase 07 renderer preferences and editor acceptance. There is no data migration, graph write, schema change or expanded compatibility surface. The pinned differential suite covers inherited graph/editor invariants and the Tessera restart extension has focused browser and Electron coverage.
