# Qualified boundaries; historical cause still not identified

Single V2 qualification completed11:29:18.8241564Z–11:30:46.1522890Z. All three drivers, strict observations and classifiers PASS, no retries. V1 remains failed and immutable.

Transport: worker11.7175ms,COMMIT2.5293ms; command rejected15012ms, snapshot15017ms from start(~5ms after rejection). Postcommit: COMMIT4.6081ms, return→reply27009.677ms, worker heartbeat gap27075.9825ms; rejection15013ms,snapshot27030ms. COMMIT-boundary: COMMIT27063.308ms, workerTotal27072.6722ms; rejection15007ms,snapshot27080ms. Each operation created exactlyone page/revision+1.

Both worker-postcommit and COMMIT-boundary waits reproduce the historical pattern of15s failure followed by~12s queued snapshot. Therefore that external signature plus Ecleanup cannot identify which delay occurred historically. The explicit SQL entry/return/threadCPU boundary, worker delivery timeline and heartbeat distinguish them in the qualified surface. Injected waits do not prove actual fsync, scheduling or filesystem behavior. No production repair is justified yet. All CEM01/CEM10 caveats retained.

The next proposed single original-semantics diagnostic is menu-host-v3-scope.md. It requires its own independent permission; qualification does not grant it.
