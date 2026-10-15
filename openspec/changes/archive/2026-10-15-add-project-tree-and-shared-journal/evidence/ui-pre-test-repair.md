# Limited test repair after fresh UI07 PRE FAIL

Initial PRE FAIL40a6245f9b225e757f392e6fbff2caf4b0319d3801fcb3ec58340fbb2f5f38e5 was verified against all1894 fingerprints before edits and retained unchanged in ui-pre-initial-fail.json. Its reviewer markdown and538 snapshots stay immutable. No production code, original feature, old assertion, seed, timeout, dependency, baseline, gate or prerequisite changes.

## Finding repairs

UI-PRE-01: new recoveryReload helper accepts only an actual beforeunload dialog for deliberate recovery reload of already persisted text, proves a new document timeOrigin and waits for real shell. Ordinary in-app navigation/close continues the save coordinator. Both new lost-ACK E2E and PJ16 use it.

UI-PRE-02: PJ29 now observes every canonical Notes/Minutes child's visible/hidden/visible state, aria-expanded and independent own-content folding, retaining full snapshot equality. PJ35 warms actual B and A contexts, triggers a real held A filter query, checks B's sidebar/main G/R/generation plus A-only/B-only sentinel references before release, awaits the actual response body/render frame, then checks B again. A validated bounded same-known-G/R cache is the existing SDD D4 presentation mechanism over the serial public client, not another authority or changed transport. PJ40 creates genuinely overflowing tree/main, nondefault date/kind/expansion and independent measured scrolls, verifies section round-trip/reload restoration and usable malformed fallback without editor activation or graph writes. Its note sentinel distinguishes meeting filtering. PJ43 keeps original E linked P/Q plus a Q-only sentinel and proves direct exclusion, rollup inclusion, reverse exclusion and dedup without writes, in BDD and E2E. PJ36 now actually filters general and both scoped journals including Without Project, retaining all prior detailed UUID/body/snapshot assertions.

UI-PRE-03: PJ13/14/16/44 append exact kind, one new canonical page, sole matching text block and canonical Notes child ownership assertions. PJ16 logs real browser creation requests, compares the initial request with saved intent and actual post-reload replay O/G/semantic payload/body/template UUIDs, and confirms rich text remains solely in drafts.

UI-PRE-04: PJ21 uses the real Settings menu/select, observes ISO date changing to19.03.2031, and checks unchanged original G/R/recording date/local10:30. No unused settings key or production settings change.

Additional acceptance condition: new Electron close test now holds a real event.create fetch, observes pending payload, writes newer text, requests actual native close, verifies the disabled but still live window/editor, then releases ACK and checks latest canonical body after actual restart. This is application transport gating, not native OS IME/power-loss certification.

Exact repair paths are existing new BDD steps/helper, new project-journals/project-capture E2E and new desktop project-journals test, plus this evidence and an internal cache/per-scope preference clarification in ui-implementation-contract. All are inside the reviewed UI scope. The user authorized full implementation/prerequisite split; this repair enforces the already required original outcomes, adds no product scope or approval waiver.

Production remains locked until fresh repaired PRE and actual phase:pre. Original71 acceptance, full retained web/worker/Electron/package/cross-shell/parity/verify, own Verify/fresh POST/actual POST/sync/archive still pending.
