# Target architecture

```text
┌─────────────────────────────────────────────────────────────┐
│ React renderer / editor                                    │
│ UI state only: route, focus, selection, panels, drag state │
└──────────────────────────────┬──────────────────────────────┘
                               │ typed RPC + subscriptions
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Graph Client                                                │
│ command/query facade · immutable snapshots · revision cache │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Authoritative Graph Worker                                  │
│ command dispatcher · outliner · parser/ref derivation       │
│ properties/classes · tasks/journals · Datalog · render delta│
└───────────────┬──────────────────────┬──────────────────────┘
                │ commit               │ post-commit consumers
                ▼                      ├──────── search
┌──────────────────────────────┐       ├──────── sync queue
│ SQLite authoritative graph  │       ├──────── checksum
│ entities/attrs/datoms/txs   │       └──────── mirror/export
└──────────────────────────────┘
```

## Runtime profiles

### Implemented local-hosted editor

```text
Browser React -> GraphClient -> same-origin /local/editor transport
              -> serialized Node worker -> outliner -> filesystem SQLite
```

`scripts/editor-host.ts` adapts Vite dev/preview to the public desktop-runtime host. That host authenticates loopback requests, owns an exclusive graph lock and forwards validated commands to the sole SQLite worker. Compatible clients reuse its authenticated endpoint; legacy live PID locks fail safely. The HTTP adapter does not open SQLite or manufacture datoms. The worker validates semantic requests, rejects stale revisions and passes the request operation UUID into the graph transaction. Replies carry full snapshots; read-only polling discovers commits from other tabs. There is no parallel subscription publication for the same edit.

Textarea drafts, caret, selection and collapse are non-authoritative renderer state. Pending drafts survive failed requests within the live tab. Retry is explicit. The portable local editor uses full snapshots. The graph worker restores committed editor undo and redo from versioned SQLite transaction metadata for the same graph.

### Browser

```text
React -> GraphClient -> WebWorker -> SQLite WASM/OPFS
```

### Desktop

```text
Electron renderer -> GraphClient -> graph-bound localhost daemon
                  -> Node graph worker -> filesystem SQLite
```

The implemented Electron client uses a stable secure `tessera://app` origin for packaged resources and renderer-local persistence. Main proxies only the fixed semantic editor route to the authenticated loopback host; the renderer never receives its credential, a filesystem API or generic IPC. Sandboxed/context-isolated windows deny external navigation, popups, permissions and remote resource requests. A narrow validated preload handshake protects drafts during close. Main owns windows/dialogs/lifecycle, not graph state. Builds bundle the worker separately and use Electron's bundled Node SQLite. See `docs/DESKTOP.md` for launch, data and distribution details. This local editor host is not full implementation of every public CLI/daemon route in the target specification.

### CLI

```text
CLI -> same graph-bound daemon -> same worker core
```

### Remote collaboration

```text
Graph worker -> sync client -> HTTP/WebSocket
             -> graph-scoped ordered sync authority
```

## Mutating flow

```text
UI / plugin / CLI / sync semantic request
              │
              ▼
        CommandEnvelope
              │
              ▼
        runtime validation
              │
              ▼
       domain validation
              │
              ▼
     derive graph mutation
              │
              ▼
        SQLite transaction
              │
              ▼
           commit
              │
       ┌──────┴─────────┐
       ▼                ▼
 render delta       post-commit
 subscriptions      search/sync/etc.
```

## Project/journal runtime extension — 2026-10-15

The portable editor owner now runs the existing EAV transaction core through synchronous SQLite transaction ports: Node SQLite and worker-owned WASM/OPFS. The browser app worker is a validated transport adapter; it does not import graph-db or issue SQL. Prototype browser pages are adopted atomically, retaining their UUIDs, exact titles and stored revision floor. Old tables remain read-only. This worker capability is verified independently; the current React editor, including project journals, continues to use the established HTTP host.

Readiness initializes a durable graph UUID before clients receive the first snapshot. Workspace semantic commands use that identity, expected revision and one operation UUID on the existing serial owner queue. Same-transaction system receipts retain a payload digest and created owner UUIDs, without rich-text copies, and prevent restart replay from repeating effects or resurrecting undone creations. Feature metadata and canonical outliner changes share one commit and history lane. Candidate validation also protects generic edits and inverse history from invalid parents, cycles, field ownership or title collisions.

Workspace projections execute bounded parameterized Datalog reads and return immutable graph/scope/revision metadata with a canonical snapshot at the same revision. The actual database revision and schema version invalidate an owner-local immutable read cache. Client context generations reject late or malformed replies before publication. Session v1 retains bounded pending operation metadata alongside the latest rich drafts. Foreign, reversed or invalid intents retain copyable recovery input. Editor history records commit with their graph facts and become available when the same graph reopens. Earlier transactions without history records do not populate the stacks.

Trusted post-commit callbacks may consume committed reports or enqueue independent work; awaiting a queued operation on the same owner from such a callback is unsupported. A listener failure does not roll back an already committed transaction.

## Project/journal UI projections — 2026-10-15

Projects, the general journal, project journals and Knowledge are route/filter projections of the same worker-owned UUID entities. A private UI provider accepts only validated immutable tree/journal/event/snapshot frames at one graph/revision and current route generation; an eight-frame cache reuses only the same known revision and scope. Late replies cannot replace a newer context. View expansion/disclosure/filter/scroll preferences contain no editable text. There is no public plugin API or separate project database.

The UI capture coordinator retains semantic intentions and existing rich drafts, not graph facts. First input freezes creation seeds/operation identity in the existing session carrier; a stable provisional editor survives its acknowledgement. Transitions drain creation, canonical body and metadata in that order, including application IME completion. Close retains the existing empty-block/day contract. Targeted membership retries preserve independent foreign links; scalar/full-set conflicts require unchanged observed values or explicit review. Foreign/reversed/missing-owner intents remain copyable recovery data and do not resurrect graph entities. Optional storage failure is visible and does not establish a power-loss guarantee.

Universal fields provide disclosure and typed controls; Notes/Minutes render canonical blocks using the existing rich editor. Invalid typed layouts expose all canonical content and retained drafts read-only for recovery/export, without guessing protected roles from label text. A custom-layout repair editor is outside this feature.

## Core invariants

Rich block tables retain schema1 and the existing block document authority. Empty, validated table structure is meaningful content, so the shared structural predicate excludes it from empty-leaf settlement; empty text/sections retain their prior rules. Independent namespaced table-axis flags disambiguate degenerate top/left/matrix headers without adding graph entities. Cell/list editor metadata and opaque fallback nodes are view-only and restored at the canonical boundary. Resize previews affect only the node view's colgroup; one completed gesture enters the existing semantic save/history path. Rich HTML/GFM exchange is an explicit fragment profile with loss reporting and does not redefine legacy graph export. Fixed table layout and row paint isolation preserve the complete DOM and document, with no second graph authority or virtualization. Native rich-table row permutations additionally retain the existing row view descriptors and cell DOM when the complete bounded immutable row multiset and decorations match. A version-pinned prosemirror-view patch is opt-in through the table schema; changed row sets, composition, locked DOM and unmatched decorations retain native reconciliation. The pnpm patch covers shipped ESM/CJS and source, fails closed on dependency changes, and adds no graph authority or serialized state.

1. One mutable graph authority per runtime graph.
2. UUID is public identity.
3. One semantic command produces one logical operation id.
4. Every successful graph commit advances revision.
5. Parent/order define outliner structure.
6. A subtree cannot contain structural cycles.
7. Properties are typed schema entities.
8. Class inheritance is a DAG.
9. Datalog/simple-query behavior is part of compatibility.
10. Renderer applies only monotonic revision-aware immutable deltas.
11. Markdown/Org are compatibility formats, not the DB-first authority.
12. Ordered sync rejects stale writes and requires pull/rebase.


### Checked native row-permutation validation reuse (stage2)

The section editor retains the complete section/canonical/schema validator for ordinary edits and all unproved documents. A private one-use proof checks a root-table permutation of the exact complete native row objects, unchanged first row, document/table markup and every other root node. The section filter alone owns a WeakSet of documents accepted by that validator; an unseen weakly referenced base is fully validated before reuse. Proofs retain no strong historical chain. This derived renderer validation cache does not authorize graph mutations; every semantic graph command retains strict worker validation.

Validated native table sorts reuse an already-owned immutable canonical projection only when table markup and every ordered native row reference match. A bounded index of at most32 weak native/projection pairs avoids duplicating full-table serialization fragments for repeated unchanged orders without owning graph or history state. Edited rows or changed table metadata require a new projection; synchronous draft capture, semantic operations and worker validation remain unchanged.
