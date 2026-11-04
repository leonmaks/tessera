# PRE review — use-24-hour-time-inputs

Result: PASS. Fresh independent read-only review on 2026-10-18 by /root/time24_pre. Reviewer identity: GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable). Implementation identity: GPT-6 (Codex, frontier model family). No implementation or test files were edited by this reviewer.

Reviewed AGENTS.md, roadmap Phase07 exit criteria, phase quality/model rules, active control, pinned upstream baseline, complete proposal/design/tasks/delta, relevant editor/journal/domain/runtime contracts, existing BasicBlockMetadata and EventCard behavior, existing event-card/project-journal tests, domain HH:mm validation and timestamp formatter. BASE_COMMIT resolves to current HEAD 6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d. Initial working status contains only active planning/control additions; both production integration files are unchanged from baseline.

The operator explicitly chose 00:00–23:59 without AM/PM; 24:00 is invalid. A shared controlled text HH:mm input removes the platform hour-cycle dependency in both existing time entry sites. It does not reinterpret canonical data or change the graph protocol/schema. Empty remains optional. Invalid and intermediate text remains a local draft; EventCard must not send it through its currently eager semantic save callback. BasicBlockMetadata retains its existing submit validation, pair checks, pending-text flush, hidden attributes, error/retry and popover behavior. Local drafts do not introduce a graph authority. Date/text controls and identity/tree remain untouched.

Scope is suitably frozen to one new UI component, two integrations, and new unit/property/browser/BDD tests. Existing domain, worker, outliner, storage and prior phase files remain read-only. Existing summaries/journal rows already show literal HH:mm and timestamps pad getHours; test regressions suffice. No migration or public compatibility change is authorized.

Test plan is sufficient for this narrow UI fix: observable BDD before code; genuine unit/browser RED against native time controls; strict shared input markup/validation, exhaustive 1440 valid times and generated invalid values; en-US browser behavior proving midnight/afternoon/end-of-day, optional clear, invalid draft no graph revision, reload, hidden dates/content/children, plus existing popover/retry/event-card/project-journal regressions. Full verify, parity, strict OpenSpec, desktop build, OpenSpec Verify and fresh POST/machine POST are still required. Native upstream UI equivalence is not claimed for this operator-specific presentation; pinned baseline/provenance remains unchanged.

Independent read-only commands:
- pnpm exec openspec validate use-24-hour-time-inputs --strict: PASS.
- pnpm check:phase-gate: PASS (safe audit, not the PRE transition).
- git with core.fsmonitor=false/core.longpaths=true rev-parse HEAD: frozen baseline matches.
- git diff on both existing production integration files: empty.

No blocking findings. Parent must run actual pnpm phase:pre before production edits. PRE authorizes only the stated scope and test-first sequence; it does not certify implementation, POST, archive or next-phase eligibility. Mutable plans/control and source baselines are immutable review snapshots, allowing honest later implementation/task progression without rewriting this review.