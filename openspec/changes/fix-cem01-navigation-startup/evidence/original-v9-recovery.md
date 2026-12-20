# Typed timestamp boundary RCA before next diagnostic

V7 failed before scenarios because a new absolute formatter path introduced an unquoted drive colon; V8 restored the original relative descriptor and the actual parser probe passed. V8 then passed both BDD scenarios but stopped before browser launch in its added native-sample freshness guard. No CEM01 executed in either invocation. Both failures and successful BDD evidence remain.

Root cause of the new guard error: PowerShell ConvertFrom-Json automatically converted an ISO string into a date object, after which DateTime.Parse coerced it back to a culture-dependent string (11/14/2026 06:30:38) under a culture that rejected it. This is diagnostic type-boundary handling, not a renderer defect or system-memory cause.

V9 explicitly uses ConvertFrom-Json -DateKind String and invariant DateTimeOffset parsing in a single helper, loaded before BDD. The exact same helper is exercised before tests under ru-RU/en-US for fresh and stale synthetic samples and against a real native preflight sample. Culture is restored in finally. The post-BDD guard calls the in-process helper only; no subprocess or report copying is added to the critical gap. All native test outcomes remain separate. Original relative formatter syntax is retained and probed.

Request one corrected original BDD→full88 invocation with existing V7 observer/checker/probes/native sampler, new exclusive V9 outputs and same original test arguments/deadlines. No production/test changes, no cache/host resource manipulation, no historical-cause claim. Stop on failure; successful diagnostic does not authorize acceptance or archive.
