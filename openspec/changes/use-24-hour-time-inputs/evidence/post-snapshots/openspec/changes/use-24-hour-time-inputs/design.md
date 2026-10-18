## Context
Only two time-input call sites exist: BasicBlockMetadata meeting pair and EventCard local time. Native type=time delegates hour-cycle display to the platform despite canonical HH:mm values. Journal rows/summaries already display stored HH:mm verbatim; formatBlockTimestamp pads getHours.

## Decisions
Shared controlled TimeInput24 renders type=text, inputMode=numeric, placeholder ЧЧ:ММ, maxLength5 and strict00:00–23:59 pattern. Optional empty is valid. Accessible format title and aria-invalid identify invalid nonempty drafts. Preserve existing labels/disabled/value/onChange/blur handlers and focus/popover/save sequence. Do not rely on lang or hiding native AM/PM segments.

BasicBlockMetadata keeps local drafts, domain schema/range errors and save behavior on Done/Escape/outside/type change. EventCard TextValue keeps incomplete/invalid time drafts locally, sends only valid HH:mm or explicit clear through existing semantic callback and exposes a format error while invalid. Other TextValue date/text behaviors unchanged. UI validity guard only; graph worker/domain remain authoritative. No new semantic command or graph write.

Preserve pair validation, hidden attributes, text, descendants, UUIDs. No24:00 acceptance, timezone conversion, global language or date format changes. Existing timestamp/journal-row displays need regression coverage only.

## Scope / dependencies
Frozen baseline6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d. Prior completed changes read-only. Fresh PRE authorizes only shared input/two integrations/tests; no domain/worker/storage edits. Existing dependency direction unchanged.

## Verification
Fresh PRE/machine phase:pre before production. Add BDD, RED static-render contract proving text/pattern instead of native time, exhaustive valid-hour/minute property coverage, real en-US browser tests for journal/event input, optional clear, invalid draft no mutation, midnight/afternoon/end-of-day, reload, task dates and24-hour timestamps. Preserve metadata retry/popover behavior in existing regressions. Run focused tests, tagged BDD, journal-block-types/event-card/project-journals browser regressions, pnpm verify, parity, strict OpenSpec, desktop build, fresh POST/machine phase:post. Record failures honestly. Build for refresh without automated user-graph edits. No commit/archive/next phase.
