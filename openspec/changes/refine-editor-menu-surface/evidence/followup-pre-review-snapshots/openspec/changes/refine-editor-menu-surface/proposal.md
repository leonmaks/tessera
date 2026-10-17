## Why
The operator requests the Ctrl+Shift+P editor menu (МР) to match the current sage palette and square block presentation, removing the obsolete top gap reserved for corner curvature.

## What Changes
- Menu background rgb(231,236,228) in ordinary and basic journal blocks.
- Bottom border1px solid rgb(220,228,215), included inside existing measured row height.
- Basic journal descendant triangle points down when hidden and up when revealed; keep its position and native disclosure activation.
- Remove5px top margin, including the journal-specific background override.

## Capabilities
### New Capabilities
### Modified Capabilities
- `editor-ui`: editor-menu surface and top alignment.

## Impact
Bounded phase07 continuation from03dc413384475f716e0a30f8b55c11e8945fa128. This operator decision supersedes only earlier editor-menu corner-clearance/top-offset rules and menu background. No domain, worker, storage, identity or other editor behavior changes. No archive, sync, commit or next phase requested.
