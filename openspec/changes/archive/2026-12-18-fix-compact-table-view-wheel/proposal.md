# Continue scrolling from compact table settings

## Why

In the compact table workspace, the settings body reaches its scroll limit while the short table remains outside the visible window. The settings portal lives outside the document's scroll container, so subsequent wheel events over the settings never reach the document.

## What Changes

- Continue a vertical wheel action over compact table settings in the owning document pane after the settings reach the end.
- On the way back, scroll the document toward the position where settings opened before scrolling upward within the settings.
- Preserve Escape, temporary space cleanup, keyboard focus, and the graph snapshot.

## Capabilities

### Modified Capabilities

- `editor-ui`: Compact table settings support sequential wheel navigation between the form and its table.

## Impact

The table overlay controller and focused tests change. The graph and personal view format are outside the implementation scope.
