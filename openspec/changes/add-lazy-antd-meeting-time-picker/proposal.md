## Why

Meeting time needs keyboard entry and quick hour/minute selection with the same Tessera appearance. The operator explicitly selected real Ant Design and first-open loading, while retaining independently optional HH24 endpoints and lossless block type switching.

## What Changes

- Add pinned Ant Design and Day.js dependencies, bundled locally in an asynchronous renderer chunk.
- Adapt TimePicker.RangePicker for journal meeting bounds and TimePicker for the existing single event-card local time. Load shared implementation only on the first time-control opening/focus; cache success and allow an explicit failed-load retry.
- Preserve raw invalid/intermediate text, independent optional bounds, existing semantic saves and validation/retry. Scope theme to time controls using embedded Inter and Tessera sage colors.
- Retain all existing metadata, content, descendants and UUIDs on kind changes and reload. Task dates and block height/editor behavior remain unchanged.

## Capabilities

### New Capabilities

### Modified Capabilities
- `editor-ui`: lazy styled keyboard/quick meeting time selection.

## Impact

Renderer-only adapter and tests; package.json/pnpm-lock.yaml dependency update and third-party notices. No domain/schema/RPC/graph storage changes. Frozen HEAD remains6f5e3c5f1f3a5f82430010fe93ff1260b051dc8d. The uncommitted completed use-24-hour-time-inputs change is an inherited dependency, recorded before this change; its source/tests can be integrated only in the explicit scope below. Prior evidence remains read-only. No archive/commit/next phase is requested.
