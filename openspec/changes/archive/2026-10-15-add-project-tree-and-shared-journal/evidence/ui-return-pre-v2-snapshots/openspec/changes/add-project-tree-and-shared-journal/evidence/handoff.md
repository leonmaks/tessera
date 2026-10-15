# Project journal handoff — structural checkpoint

The operator requests implementation of add-project-tree-and-shared-journal, accepting the prepared product design, including multiple project associations per canonical event. Baseline is ff007f57ceb98d8781077014dafb220474541412. Only the named new planning directory existed untracked at admission; production was clean. Frozen predecessor artifacts are read-only and independently hashed. The Logseq pin remains be800f171172c259d4dd942346e4d247a0783738.

This checkpoint authorizes only a trusted outliner semantic composition boundary and shared ordered history. Prepared changes must not commit or register history until the composed transaction succeeds. Content and typed metadata commit once, with caller operation identity. Validation/commit failure changes neither facts, revision nor history; inverse applies only owned changes and refuses conflicting foreign updates. Persistent identity/schema/receipt facts are retained by user undo, not accidentally replayed. Existing direct structural operations retain behavior and parity.

The concrete public API and tests must be admitted by fresh PRE. No parser, DB schema, gate-script, dependency or renderer changes are permitted in this checkpoint. Later domain, runtime and UI production each need separate reviewed scope and PRE; there is no automatic phase transition.

The admission BDD checks PJ01/PJ14 may remain expected RED until their runtime/UI checkpoint. They must not be relabelled PASS. The tension between those pending RED checks and checkpoint full verify requires an explicit reviewer decision before structural implementation; no test exclusion or gate weakening is authorized by this handoff.

Review identities use honest GPT-6 Codex frontier family metadata; no exact serving identifier or stronger distinct model is claimed. Fresh review is delegated under AGENTS.md. No live user graph is touched, so no backup of a live graph is taken during admission; production migration tests will use real temporary SQLite owners and consistent backup interfaces.
