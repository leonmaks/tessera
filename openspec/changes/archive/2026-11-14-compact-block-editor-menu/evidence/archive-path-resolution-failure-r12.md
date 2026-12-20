# Archive verifier path boundary repair

The completed-move V2 integrity command passed all32,776 immutable archive-file hashes, then exited1 in POST packet resolution: historical `openspec\\changes\\compact-block-editor-menu\\evidence\\r11-sort-isolated.json` resolved to null instead of expected SHA256 b376c87566e17e5a0ffadab959966ed0a36883c2c8b12246d0ebf92ba0730cca.

Root cause: the new archive verifier handled forward-slash prefixes only, while the frozen historical POST packet contains Windows-separated paths as well. V3 changes only the path resolver to normalize backslashes before applying the exact owned-root relocation alias. All expected fingerprints, historical files, sources, thresholds and acceptance results remain unchanged. The immutable V1/V2 files and original packet are preserved. Require a full V3 run and fresh read-only closeout review, not a partial PASS from the failed V2 run.
