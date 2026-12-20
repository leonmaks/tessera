## Why

The block menu inserts a top-level section after the entire paragraph and rejects selected text. This places the section below the intended line in a multi-line block. The same action must use the live caret or selection. The named undo controls must honor the creation history.

## What Changes

- Use the current supported caret position at the top level and in nested section bodies.
- Move selected text in supported rows into the new section body with its formatting and order intact.
- Route immediate named undo to the active editor history before considering graph history.

## Capabilities

### Modified Capabilities

- `editor-ui` changes the existing rich section creation contract.

## Impact

The block menu and editor section command use the current editing pass. The graph keeps the existing content command, schema, block identity and acknowledged undo path.
