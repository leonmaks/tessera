# Why

The operator explicitly rejects the legacy journal selection/drag handle, two vertical strokes and separate left gutter, and requests the Unit Card triangle inside the block with no additions. This supersedes only the selection-preservation portion of the completed but unarchived refine-basic-editing-blocks checkpoint.

# What Changes

Remove journal selection UI/drag targets, related hints and selection-driven shortcut; stale restored selection must remain invisible/inert. Keep ordinary-page/event-field selection unchanged. Move the same native parent-only details marker inside the shared hover/underline surface in read and edit modes; leaves reserve no fake marker/gutter. Keep tree indentation/guides and all right-side content/height/edit/save behavior unchanged. No icons, features, typography, palette, graph/schema/protocol or dependencies are added.

# Capabilities

Modified: editor-ui. Explicit operator extension TESSERA-UNIT-CARD-JOURNAL-SURFACE, not upstream UI parity. Public semantic command/UUID/transaction contracts remain unchanged.

# Impact

Three renderer paths and four test/BDD paths only; exact scope in design. Existing affected journal tests receive explicit scenario substitutions for removed selection, retaining unrelated assertions; no parity expected value/fixture/baseline/seed changes. Rollback restores frozen renderer sources only, with no data migration. Frozen pin be800f171172c259d4dd942346e4d247a0783738 remains.
