# Fresh PRE review R1 — FAIL

Reviewer: GPT-6 / Codex, fresh read-only subagent `/root/pre_review`, exact serving variant unavailable. Review performed before production changes; parent records the returned verdict without changing it.

Findings returned on 2026-11-04:

1. Main editor-ui requirement “The shown menu is an integral element of the edited block” forbids menu DOM focus, while new D8 permits a focusable keyboard selector. A narrow MODIFIED requirement must preserve geometry/background focus and permit labelled controls to focus without ending the editing pass.
2. Native update+undo parity lacks an approved executable adapter. Existing composition oracle has no undo. Declare a bounded independent fixture adapter using actual native worker undo, preserve existing runner/oracles/baseline, and establish feasibility. Manual inverse transactions do not constitute native undo. Compare preservation of each provider's opaque order tokens and normalized sibling order, not cross-provider token bytes.
3. Exact compatible Details dependency metadata was unavailable in the review sandbox (DNS failure); provide actual registry evidence.
4. New active control, frozen baseline, scope and inherited dirty-path fingerprints remain pending. No production authorization is granted.

Favorable findings: D7 additive summary-level codec scope/rollback, preservation of legacy content, local disclosure, row targeting and caret regression plan are coherent. These findings are not PRE PASS.

Reviewed planning hashes returned by reviewer:

```text
proposal.md e4779691704e17a85417f9c484d219b2717a86fd9055154664e118ab6e7530c0
design.md 372806ef0fc1c74eb3660eb50399cb9de5cea26af737da31f72e1855bd4c39f6
specs/editor-ui/spec.md bdd534c004ca3b3a2c4a04afdaa158019b1ac0cbf95c4a09315ce2628b38a929
tasks.md a255b34603231cff217f4cb910cd600393eb26019b645907a01b1d8ec6f2dbd5
tdd.md d990392787468a62058b39a23d85d2bbbe82c24cc1f15e6fe7283ee8452aca3b
bdd/rich-editor-section-01.feature bcb668280247cc998823ebe132fe86da1c1a2c53c39a044ea4f2a43efa5d7cee
```

Repair is permitted only in the active planning scope, followed by another genuinely fresh read-only PRE. No gate report is changed from FAIL to PASS by the implementer.
