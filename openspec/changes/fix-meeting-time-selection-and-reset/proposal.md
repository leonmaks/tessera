## Why
The operator found four related meeting-time defects: choosing minutes first ignores the visible09 default hour, editing a reopened start does not shift its saved end, the block footer lacks an explicit full time reset, and a closed invalid form leaks its error into a valid saved-time summary.

## What Changes
- Explicit minute selection with no valid hour uses09, retaining any valid existing hour. Opening/navigation alone still assigns no time.
- A valid start edit recalculates a valid/empty end from the current duration, including reopened manually saved ends and overnight offsets. Invalid intermediate text is retained for correction; direct duration-edit and end-edit manual protection otherwise stays.
- Add an accessible cross immediately after the saved meeting summary; clear both clocks/offsets atomically through the existing semantic metadata command. Clear cached meeting draft only after success; preserve text/tree/task attributes/type. Failure remains recoverable.
- Keep form validation errors inside the form; Close retains its raw draft/error but shows only saved metadata outside. Separate closed action errors from form errors.

## Capabilities
### New Capabilities
### Modified Capabilities
- `editor-ui`: minute-first default, start-anchored recalculation, explicit reset and local validation scope.

## Impact
Four UI/helper files and regression fixtures; no domain/schema/worker/protocol/dependency changes. Explicit product decision supersedes the old valid-prefilled-end protection for start edits only. Historical OpenSpec artifacts remain immutable; affected current product tests are updated under this new PRE scope, never upstream parity tests.
