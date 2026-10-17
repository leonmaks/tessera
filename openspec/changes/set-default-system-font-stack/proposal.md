## Why
The operator requests an exact default system-font fallback stack for Tessera.

## What Changes
Replace only the root font-family with: -apple-system-body, ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol". Inherited UI and editor typography use this stack.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- editor-ui: default typography.

## Impact
One CSS declaration in apps/web/src/style.css. No graph, protocol, stored document, layout or architecture changes. Product visual decision; upstream semantic parity remains unchanged and the pinned parity corpus must pass. No migration; rollback restores the prior root declaration.
