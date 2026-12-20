# Independent causal review: original-command V9

Source: final response of fresh read-only reviewer `/root/cem01_original_v9_causal_review`, 2026-11-14. Recorded by the implementer as scribe; this is not implementer self-approval.

Reviewer identity: Codex/GPT-6 family per session instructions; exact deployed model/build unknown. No files modified, tests launched, gates run, or host settings changed by reviewer. This is a causal assessment with independent raw calculations, not exhaustive worktree integrity audit, PRE, POST, phase acceptance or archive approval.

**Conclusion: CEM01 was not reproduced; no causal repair is established. The full run failed and must remain a hard stop.**

Independently checked final receipt, browser report, sort attachment, observer events, CPU profile, browser trace and native commit stream:

-88 selected,77 executed once,76 passed,1 failed,11 unrun. Zero actual repeats/retries. The derivative analysis field repeatedOrRetriedCases erroneously included zero-result cases; keep the original and add the explicit correction.
-CEM01 passed5824ms, timeout30000ms, retry0. Initial goto1553.4125ms; capture added199.9134ms.
-100x50 sort:20 warmups,100 measured values, six values over300ms, max410ms. Failed assertion and budget intact. Global error only max-failures stop. Later ResizeObserver warnings prohibit describing clean stderr for the whole run.
-Target observer exited dropped0; trace reports no data loss, zero dropped events and successful capture. This supports first-navigation observation, not profiling the whole suite.
-CPU1260 samples over1490.718ms; standalone profile begins47.919ms after trace navigationStart, Internal trace profile begins82.299ms before. Standalone CPU JSON omits the initial interval.
-572 valid native samples; five samples bracket first navigation and observer return, min commit headroom4,123,365,376bytes. Whole-window minimum2,463,866,880bytes, max sample gap1638ms. System-wide samples do not establish historical renderer/Vite exhaustion or exclude shorter excursions. Sampling ends before sort and cannot explain its failure.
-Original reporters/files/DEBUG/TEMP/PATH/zero-retry/max-failures arguments restored; precise historical timing was not. Gap4.6316ms versus50.9601ms historically (JavaScript truncation produced5ms in analysis). Instrumentation and historical host/cache differences remain material.
-Operator-confirmed C: cleanup is an unmeasured environment intervention. Current pagefile configuration gives a possible disk-to-commit mechanism, not demonstrated cause. Historical PowerShell OOM is process-specific. npm-cache cleanup does not establish Vite-cache reset or installed-dependency repair; observed entry points do not install packages.

Next justified work is preservation and read-only analysis of the existing sort attachment/trace under explicit diagnostic scope. No rerun to green, budget change, invented resource threshold or attribution to the first-navigation profile. CEM01 still lacks reproducing causal evidence and a supported repair scope; implementation, acceptance, POST, archive and next phase are not justified.

## Reviewer-provided SHA-256 fingerprints

Paths relative to this directory:

| Artifact | SHA-256 |
|---|---|
| receipt.json | c634beaec5ed0167cfd04567f32e45e581ac103a524ee91c335a58360af9b4c6 |
| browser.json | 4323d0cb9a2c0baa12fd7765b0649f7a3aff21a5b476554aac154fed4e325a2d |
| analysis.json | 8c8fb166f99b10c9146e8f6bdca2147243539668d9e292208f155a7af3ec223b |
| commit.jsonl | c1c29fe7a63e59d2fae9d601f9a0d42f13af9f4b08eeda70afd32c5038348071 |
| observers/50032-erCNl3/events.jsonl | e8079caeab852e0aabf05c54a74b0da5ab98da99a9527ea2915e218c3f467f24 |
| observers/50032-erCNl3/first-navigation-cpu.json | b21e37b7dc3232a7ffcab701e7047de6ac82d70e34231b2f69d8e072b40cbe68 |
| observers/50032-erCNl3/first-navigation-browser-trace.jsonl | ec2a179e70490b0a917da3b5a30eba7f14d3eedd4216299d99e16ff56e22d1e6 |
| browser-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget/attachments/sort-fad0385e0544f91ffcda5471cf2bc5edc69e5cf0.json | 02df337c7173199c92b313feeae37e09102de542523d64a28258b3b531cea252 |
