# Handoff checkpoint — 2026-11-12

The operator explicitly requested implementation of add-rich-block-tables-stage-1, handoff, independent PRE and mandatory testing. This checkpoint selects only that change as a Phase07 UI repair with the planned, explicit Phase14 codec/selection, Phase08 rich interchange and portable-worker settlement dependencies. No next phase starts.

## Frozen inputs and scope

- BASE_COMMIT is the existing HEAD, not moved to hide inherited work. The initial capture exposed Windows long-path enumeration warnings, so it is retained unchanged as diagnostic evidence. The authoritative pre-production capture is handoff-v2/inherited-dirty-inventory.json and handoff-v2/pre-snapshot-manifest.json, enumerated with core.longpaths=true and core.fsmonitor=false without changing Git configuration.
- handoff-v2/proposed-control.md contains the exact implementation/test paths from design.md. Existing inherited paths in PROCESS_CONTROL_SCOPE are accounting-only: this change does not authorize edits to them. Their actual existence/hash is frozen separately.
- The current HANDOFF_REQUIRED record is retained as inherited-control.md. Only after independent handoff approval will its reviewed proposed replacement be installed with PLANNING. Production remains prohibited until independent PRE PASS and machine phase:pre PASS.
- Human product decision: preserve validated empty tables, including1x1, on settlement. No new RPC or DB schema, migrations, raw writes, renderer graph authority, paid dependencies or unrelated cleanup.
- The implementation/test model is the current GPT-6 Codex frontier family; exact serving variant is unavailable. A fresh inherited-stack read-only reviewer must identify itself honestly. No Qwen/DeepSeek identity is impersonated and no unobserved model tier is asserted. Existing machine policy recognizes frontier identity; a MODEL_SWITCH_REQUIRED result stops implementation.

## Review and evidence

Independent handoff reviewer checks repository/phase state, scope, frozen inputs, product decision and suitability for a fresh PRE. PRE is a separate fresh read-only context checking the entire implementation plan, scenarios, authority, compatibility qualifications and verification obligations. The implementer merely records the reviewer's actual report with artifact hashes; it does not issue its own approval.

PRE hashes should fingerprint immutable pre-snapshots of mutable production/control/task inputs and the reviewed plan/spec/BDD/handoff artifacts. The agreed lifecycle includes later checkbox updates and PLANNING→IMPLEMENTATION after machine PRE; these are progress/lifecycle bookkeeping, not permission to change reviewed behavior. Any behavioral/scope amendment needs a new PRE. Current mutable control/task files must not be fingerprinted then silently edited; their frozen reviewed snapshots and lifecycle transition contract are fingerprinted instead.

## Execution after PRE

Activate the frozen scope only on machine PRE PASS, then BDD bindings and minimal failing tests precede each production slice. Run focused tests, property/contract/UI/restart tests, pinned regression parity, pnpm verify, fresh POST and archive gates. Missing native evidence stays unqualified and blocks required exits; candidate-only table extension tests are never called native parity. No failing required assertion, budget, fixture, seed, baseline or gate is weakened to proceed.

Initial stage status:0/33 implementation tasks. This handoff document is not PRE PASS or implementation evidence.
