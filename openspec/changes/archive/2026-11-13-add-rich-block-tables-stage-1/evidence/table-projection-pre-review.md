# Supplemental independent PRE — PASS

Fresh read-only reviewer `/root/table_projection_pre`, GPT-6 Codex family; exact serving variant and numeric tier unavailable. The reviewer sent the scope PASS before production edits. Its final report followed while the approved repair was being verified. No files were edited, tests executed or transition gates invoked by the reviewer.

> Supplemental PRE PASS for the proposed repair within add-rich-block-tables-stage-1. No scope or behavioral artifact amendment is required.
>
> RBT15 and task6.2 require invalid/oversized input rejection before document changes. Design D5 requires worker validation before atomic commit. transaction-engine requires rejected validation to preserve revision, facts and history. All proposed production and regression paths are already explicitly approved.
>
> Approved constraints: validate the complete canonical table document’s plain projection using the existing 200000 content schema; retain authoritative checks before insert/set/settle writes and UI checks before dispatch. Preserve non-table behavior, stored legacy data, existing limits, opaque handling and graph authority. No protocol/schema limit increase or load-time normalization is authorized.
>
> Current regression evidence is appropriate: insert incorrectly resolves; set/settle reject after revision advances; oversized HTML changes the draft. table-projection-atomic-red-v2.txt records four failures and eight passes. Make these permanent checks pass, verify the accepted boundary and combined surrounding-content projection, then complete required verification and fresh POST. This approval is a supplemental scope review, not POST or archive authorization.
>
> For archive evidence, preserve historical review reports/manifests byte-for-byte. Record their hashes and an exact leading-prefix relocation map from active root to archive root. Verify relocated artifacts through that map, as the existing nested-sections archive does. Finish phase:post before moving the change; afterward use HANDOFF_REQUIRED, next-phase/archive disabled, and audit plus archive-integrity checks. Fingerprint immutable control/task snapshots for POST, or obtain renewed review after changing any directly fingerprinted input. Do not rewrite historical approvals merely to make paths resolve.

Historical reviewed fingerprints supplied by the reviewer (pre-repair bytes; deliberately not rewritten as current implementation fingerprints):

```json
{
  "AGENTS.md": "89d7cf8afbbe3541d4bb03373014855955a1717d8a89b2a483bc358a109d4201",
  "docs/IMPLEMENTATION-ROADMAP.md": "1451f2c6a954276c709307eadce77a0a63104c7aa51a4e5e01c7739949e13531",
  "docs/PHASE-QUALITY-GATES.md": "c8a262c4fe0f153ccfc80c01e15dc755d1c7a38c843d761599a14d1488222aa2",
  "docs/workflow-models.md": "236481daa18004f2f7bdea7a4185f58b31c73b43439ac75abdae573645412dfb",
  "docs/phase-control/CURRENT_PHASE.md": "4da6d10b10cda48b39bb3c2f66ec6ae1099b4ca1c2340fb30aa7dd331a296b0a",
  "upstream/baseline.json": "59630cd9ee34ed05ba897a41c887c8d3f40ab08e0e33e05cb3c8e3331f44a4d8",
  "openspec/changes/add-rich-block-tables-stage-1/proposal.md": "0c0896d38bbfe1711e0177fc34a0f5f17556215d3781356c29e72d4c188cfc0c",
  "openspec/changes/add-rich-block-tables-stage-1/design.md": "f458fa34252cb606e81977269e04b8b10bb2ec8d6f03a0afb4f1d1688e687be9",
  "openspec/changes/add-rich-block-tables-stage-1/tasks.md": "1727b11d4b72b20b22d79aa350b1cb71025818d0ed531686001956af90e2302b",
  "openspec/changes/add-rich-block-tables-stage-1/specs/editor-ui/spec.md": "2f08e28a59cf7bebd01b930739194b88a5b009b4cceb0d87c6a14fdc42c88741",
  "openspec/changes/add-rich-block-tables-stage-1/specs/import-export/spec.md": "fb665b7ea4d534d5eb2bf1574881721d68a84da73f417da66173a5cf7b24180e",
  "openspec/changes/add-rich-block-tables-stage-1/bdd/rich-block-tables-stage-1.feature": "22f8d9e245701ac8d007061dcec6ba99f7185382c0bd1eb95ed71dd5b44f3ed3",
  "openspec/specs/editor-ui/spec.md": "2803d1e2075a8f42db49dc735a9d47e65a0fce40342dc2dec4295f4010d9fc7b",
  "openspec/specs/transaction-engine/spec.md": "bfc577e7f06e59097d7f08613056469d1c127badaf10466da861374f2412bc72",
  "openspec/changes/add-rich-block-tables-stage-1/evidence/pre-implementation-gate.json": "0d1d7739eca9c6c7598fbbacbe0b30f06fd4b552aea3b34cc9f33058df0c52be",
  "packages/domain/src/editor-protocol.ts": "f782d260737b2089d71c38dedc702598116640d7cea6caded35c7fd4bdacff7e",
  "packages/domain/src/rich-table-content.ts": "fa205e0a36fcad9896a76e6dad39ce922747ea974f51bcf391600422e33a0177",
  "packages/domain/src/rich-document.ts": "387979fcf4f47986fa5859601d1ef3087a2153386a30cbe417d05771e55d57ea",
  "packages/graph-worker/src/portable-editor-runtime.ts": "849ba5d2e1ca566366db2ed09d04575b52378b71b0f269e9566cf120bd18483c",
  "packages/editor-ui/src/article-paste.ts": "67e6c29224509bd3d78adbcae342bc13987c7d35f74dbafe33602c189f7a0679",
  "packages/editor-ui/src/rich-table-clipboard.ts": "c141452bd88d1cbda80dbf4e9ae1283acaa36df3705378572d4b5422e59a6387",
  "tests/contracts/rich-block-tables.test.ts": "cf04a10dfc8340efea84e79d6cc50f7fbea7fb13aead94aa12572df285c0baf7",
  "tests/unit/rich-table-clipboard.test.ts": "1aaedcd206fb7a8d3f8d449fe13b93ee5a87af2c62f90d0bb0d06286e6b2789d",
  "openspec/changes/add-rich-block-tables-stage-1/evidence/table-projection-atomic-red.txt": "e399c3917b1469ffd2cf7428fbcf4260dea29ce7b680ae9b7eb7e3d392ff5636",
  "openspec/changes/add-rich-block-tables-stage-1/evidence/table-projection-atomic-red-v2.txt": "e427b2fd50c301fc2308ac00a4cf20909f4ad2907bc9f7939a152b4baeb00144",
  "scripts/phase-quality-gate.mjs": "15df525bed002a275eaf02124bc6958aa39619c9fe596130dc91b651d1cabe6c"
}
```
