## Why

The operator rejected the Ant integration's visual result and weight and explicitly requested its removal and an independent native React implementation of the same keyboard plus quick hour/minute selection. This supersedes the library requirement of add-lazy-antd-meeting-time-picker while retaining all capture/data contracts.

## What Changes

- Remove direct antd/Day.js dependencies, orphaned lock entries, their dedicated notice file and Ant-specific runtime/CSS.
- Replace the asynchronous picker module with independently authored React/HTML/CSS: labelled HH24 fields, explicit per-bound clearing and two equally sized labelled hour/minute columns for the active bound.
- Keep first-open code loading, optional endpoints, raw invalid drafts, existing semantic save/error/retry, block type retention, and the single event localTime model.
- Migrate the existing five library-specific browser cases to vendor-neutral controls, preserving every behavioral assertion; add geometry, keyboard navigation and part-selection invariants. Retain historical evidence read-only.

## Capabilities

### New Capabilities

### Modified Capabilities
- `editor-ui`: lightweight first-party meeting time selection in place of Ant.

## Impact

Phase07 renderer/dependency repair only, with new independent PRE/POST. No domain, RPC, schema or graph authority change. Frozen base6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d remains unchanged; previously completed uncommitted HH24 and Ant work are inherited and recorded, not reset/hidden. No commit/archive/next phase is requested.
