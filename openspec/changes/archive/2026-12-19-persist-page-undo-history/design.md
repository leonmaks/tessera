## Context

The worker owns the outliner stacks and their command queue. The SQLite core already commits versioned graph transactions and JSON metadata together. Existing patch validation and the authoritative graph transaction path also govern history after reopen.

## Goals / Non-Goals

Persist committed shared editor history for a local graph. Preserve ownership rules, undo ordering, operation identity, and transaction rollback. Local editor drafts and browser navigation history have separate lifecycles.

## Decisions

The portable editor worker opts into a trusted SQLite read port for editor history metadata. A committed reversible operation records its patch entry, created identities, and retained cells. An accepted undo or redo records the direction of the stack transition. Versioned records are checked and replayed in transaction order at worker startup. Existing records without the history marker contribute no entries. Replay does not perform graph mutations. The mutation path prepares the event from the same validated history entry, commits it along with the facts using the existing transaction input metadata, then updates the worker cache. Recovery neither changes revisions nor publishes graph changes. No record is written for a rejected or empty operation. Fresh commands after undo clear redo as before.

## Risks / Trade-offs

History consumes additional disk space because inverse operations need original values. Each commit adds one event proportional to its changes; it does not rewrite the stacks. Only the worker reads the history payload; reports, projections and graph facts expose no new history data. Reject malformed or inconsistent stored history at the worker boundary, before any inverse can run. Explicitly supported roll-forward is from a database without history markers to the new format, starting with the next committed edit. Older executables ignore the new metadata; edits on such a build are outside the restored stack and guarded by the usual owned-fact conflicts when reopening on a newer build.
