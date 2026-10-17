# Unify directional arrow icons

## Why
The user selected a single filled right-pointing SVG for all navigation and disclosure buttons. Current controls mix text glyphs, stroked arrows and chevrons.

## What Changes
- Render the supplied geometry everywhere an application button denotes a direction; rotate the same SVG for left/down/up states.
- Preserve button actions, dimensions, labels, keyboard access, disabled states and graph invariance.
- Provide the requested live demonstration project through existing semantic commands, independently of the UI implementation.

## Capabilities
### Modified Capabilities
- `editor-ui`: unified directional affordances and replace the feed's double-chevron presentation with the same single rotated arrow.

## Impact
Phase07 presentation-only repair of explicitly named previous-phase UI files. No graph, transaction, protocol, persistence or dependency change. The user clarified that native dropdown arrows and native disclosure markers are excluded; only navigation/disclosure buttons are selected. DB graphs remain the selected profile. Existing pinned upstream parity is regression evidence; the chosen SVG is an explicit Tessera product decision, not upstream visual parity. No migration or data rollback is required.
