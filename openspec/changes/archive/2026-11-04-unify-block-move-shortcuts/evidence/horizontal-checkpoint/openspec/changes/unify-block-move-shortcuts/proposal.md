## Why
The operator explicitly unifies all block moves under Alt plus a physical arrow: Up/Down reorder siblings and Right/Left change nesting. The former Alt+Shift Right/Left bindings and their hints must be replaced consistently.

## What Changes
- Alt+ArrowRight nests under the previous sibling; Alt+ArrowLeft raises one level. Remove the former Alt+Shift Right/Left bindings rather than retain aliases.
- Update the same ten-command menu and page hint to Alt+→ / Alt+←. AltUp/Down, AltShift insertion/endpoints/deletion, ShiftF10 and CtrlZ retain their meanings.
- Preserve existing layout independence, IME/form/modifier/repeat guards, semantic command authority, save/retry, subtree identity and caret.

## Capabilities
### Modified Capabilities
- `editor-ui`: consistent Alt-arrow movement bindings over unchanged structural semantics.

## Impact
Phase07 renderer checkpoint over completed uncommitted add-block-actions-menu and add-block-reorder-actions. Frozen Git base remains7f9417daae5af705e33eb17386fe169251679c41; prior evidence and source overlays stay immutable except the explicitly listed source/test migrations. No worker/domain/dependency/baseline changes, commit/archive or normal-app restart.
