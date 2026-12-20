# Qualification V1 stopped; no accepted classifier result

Single reviewed invocation2026-11-14T11:25:38.6212556Z–11:26:09.3859142Z. Transport driver exit0, observation checker exit1. No postcommit/commit cases executed; no classifier invoked. Preserve all V1 logs/audit/graph/result and permission as consumed.

The deliberately delayed response produced the original TimeoutError text at15008ms. Actual semantic creation appeared once at revision2 from1; subsequent snapshot6ms. This is synthetic mechanism evidence only, not oldcause. Its fast snapshot differs from historical11650ms.

Observation audit correctly rejects missing endings from20988-1.jsonl and20988-3.jsonl. Both start records main:false without graphPath; neither is the graph worker. Main20988-0 and actual graph worker20988-2 have endcode0/drop0; graph worker path belongs to lab. Auxiliary loader worker logs end at heartbeat samples, with no end/dropped counter. Their exact shutdown behavior is not established by these logs; no records are relabeled complete.

Root cause of qualification failure: observer attaches to every Node worker isolate, including auxiliary module-loader workers outside intended host/graph boundary; the completeness rule expects process.exit markers these auxiliary threads did not emit. Repair observer scope at initialization: record only main thread and workers carrying a graph path, explicitly declare that surface. Do not relax checker, synthesize end markers, alter V1 output or remove failed records. New V2 launcher/observer/packet require fresh diagnostic review before exactlyone invocation. All original tests and production source remain unchanged; CEM01/CEM10 and Ecleanup caveats remain.
