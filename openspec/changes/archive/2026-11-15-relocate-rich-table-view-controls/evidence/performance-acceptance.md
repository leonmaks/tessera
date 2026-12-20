# Native performance acceptance

All three original unpartitioned invocations in acceptance-r8 passed at workers1/retries0, trace disabled only for these performance runs. Production is byte-identical to acceptance-r5; fixtures, seeds, warmups, sampling and budgets remain unchanged. Native report/log/command/exit-code provenance is recorded in acceptance-r8/ledger.json; each native test also attaches its complete raw JSON.

| Measurement | Observed | Existing limit |
| --- | ---: | ---: |
| 100x50 sort maximum click to local paint,100 measured samples | 299.6ms | 300ms |
| 100x20 view actions p95,100 measured samples | 69.3ms | 150ms |
| Pinned scroll frame p95,100 measured samples | 16.9ms | 50ms |
| Maximum pinned header drift | 0.5CSS px | 2CSS px |
| Stage1 100x20 editor mount | 829ms | 1500ms |
| Native key input p95 | 51.4ms | 100ms |
| Native20x10 paste | 310.3ms | 1000ms |

The sort margin is only0.4ms in this run. This is a measured PASS on this host, not evidence of comfortable headroom or equal latency on other hardware. Preserve the full120 raw sort samples, with20 warmups excluded from the100-sample maximum; worker acknowledgement-after-paint timings remain separate and are not presented as local-rendering latency. View/scroll retain their120-value arrays. The unchanged stage1 native-key test executes120 inputs but writes only the100 measured values after slicing20 warmups; it does not persist those20 warmup values. The original sample methods remain intact. No repeated run was selected to replace a failing performance result.
