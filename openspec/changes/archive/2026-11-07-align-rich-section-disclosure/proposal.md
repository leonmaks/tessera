## Why

Rich sections currently use triangular markers, retain a border when collapsed in the editor, and indent their bodies farther than their titles. The operator supplied circle-plus and circle-minus SVGs and requested a shared text edge and a centered line only when open.

## What Changes

- Present circle-plus when collapsed and circle-minus when expanded, in reading and editing.
- Show a vertical line below the expanded control on its center axis.
- Give each section one text indent shared by its title and body. The rule applies at every nesting level.

## Capabilities

### Modified Capabilities

- editor-ui: Section disclosure presentation and alignment.

## Impact

Two production files: the shared web stylesheet and the existing editable section NodeView. The same reading markup and editing controls retain their local state, focus and keyboard actions. Graph data and protocol are unaffected.
