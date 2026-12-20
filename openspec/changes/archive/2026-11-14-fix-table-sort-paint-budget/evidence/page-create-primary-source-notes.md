# Primary-source context, not historical causal evidence

Read during resumed investigation2026-11-14:

- SQLite atomic commit: https://www.sqlite.org/atomiccommit.html . Commit includes durability flush steps and filesystem operations; a transaction's construction timestamp or file mtime cannot replace a measured COMMIT return boundary. This supports recording that boundary and retaining durability settings; it does not prove that the old failure was a flush stall.
- Node worker threads: https://nodejs.org/api/worker_threads.html and https://github.com/nodejs/node/blob/main/doc/api/worker_threads.md . Worker termination can interrupt execution. This is context for why auxiliary worker logs may lack orderly in-thread exit handlers; actualV1missing-end records remain incomplete, and no unobserved termination mechanism is asserted as proven.

No production, deadline, retry, SQLite PRAGMA or test change follows from these sources. Historical page.create cause and CEM01/CEM10 remain unresolved pending actual correlated evidence.
