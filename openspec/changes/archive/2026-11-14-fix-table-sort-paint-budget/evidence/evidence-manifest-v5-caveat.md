# V5 output-log caveat

The V5 inventory command succeeded but its stdout was redirected to evidence-manifest-v5.log inside the inventoried directory. The generator excludes only the original evidence-manifest.log, so V5 captured its own output log before the command wrote the final summary. That single V5 entry is stale. Do not use V5 as an unqualified final inventory. Preserve V5 and its log unchanged.

Generate V6 with stdout returned directly to the tool, outside the evidence tree. V6 fingerprints the completed V5 artifacts and this caveat. This inventory issue is unrelated to production/test behavior and does not change the R5 FAIL or pending operator disposition. CEM01 and every earlier evidence file remain preserved.
