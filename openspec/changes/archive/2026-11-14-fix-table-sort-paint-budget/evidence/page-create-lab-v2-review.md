PERMIT_ONCE

Fresh read-only diagnostic reviewer: `/root/page_create_lab_v2_pre`; selected interface gpt-6-astra, exact serving build unknown. Inspection only; no edits, probes, tests, or qualification scripts executed.

Permission covers exactly one invocation of `run-page-create-lab-v2.ps1` from `E:\dev\codex\tessera_2`, with the reviewed packet unchanged. Its exclusive V2 destination does not currently exist. All ten packet fingerprints match actual files.

V4 differs from V3 only by the main-thread-or-graph-path initialization guard and declared observation surface. The strict checker remains unchanged: every emitted log requires a genuine terminal record, zero exit/drop counts, and complete worker and HTTP/fetch lifecycles. Auxiliary worker health is outside V2 coverage and must not be inferred.

V1 remains a consumed, failed qualification. Its driver passed with a 15008 ms TimeoutError, revision 1→2, one matching page, and a subsequent snapshot in 6 ms. Main thread 0 and graph worker 2 ended with code/drop counts zero; auxiliary threads 1 and 3 lack endings and graph paths. The audit correctly rejected them. V1’s receipt records stopping before classification or subsequent cases.

V2 reruns transport → postcommit → commit as new qualification, each once, stopping on any failure. Reviewed bounds retain 27-second injection, original request deadlines, 65-second driver watchdogs, 15-second checker subprocess bounds, and owned-process cleanup. No retries or forged endings are introduced.

Key SHA-256 fingerprints:

- V2 packet: `9882cacd4a7065a7001a970548cca7912310f67e39d4c21e5e86c8245e8fc710`
- V2 launcher: `ccf06b331b8fe19700f8c4718e8d490c8f995ffebea40f4b253fe74ed30fff3a`
- Observer V4: `521aa6ed22b1d2dfba4e1a8a5088df858594890c6c8def17c5e991ef68715a11`
- Strict checker: `0328205494136392f09fd03a448cbb20dfb67e1cabaf14dd7ee6d5660e036349`
- Driver: `d46a686ba054cdc63d6eac3b37c69c8aeafd77786ce67525538fd8f17799eaa0`

This permits only the single synthetic V2 qualification, not production implementation, original diagnostics/tests, acceptance, POST, or archive. Preserve V1 and all partial V2 evidence. Success would qualify instrumentation within its declared surface; it would not establish historical timeout cause or actual fsync behavior. CEM01/CEM10 and Ecleanup limitations remain.
