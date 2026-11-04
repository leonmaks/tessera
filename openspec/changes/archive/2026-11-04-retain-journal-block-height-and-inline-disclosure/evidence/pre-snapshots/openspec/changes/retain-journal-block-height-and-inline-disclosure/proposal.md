# Why

Journal blocks lose their resize affordance on entering an edit pass, use square bottom hover corners, and expose obsolete right-side expansion buttons. The operator requests persistent chosen height, a double-click bottom-edge toggle, and subtle Unit Card text-end disclosure.

# What Changes

- Equal corner radii and a shorter inset blue hover underline in reading and editing.
- One presentation frame for read/edit; chosen height survives focus, navigation and reload as graph-scoped local view preferences.
- Double-click bottom edge toggles one line / remembered height.
- Remove journal right-side fold/fullscreen buttons; show a pale native Unit Card triangle after visible text only when clipped. Click reveals all content. In full editing, a left triangle after the last line restores chosen height.

# Capabilities

## Modified Capabilities
- editor-ui: journal-day block presentation and local height preferences.

# Impact

Bounded Phase07 renderer continuation. Ordinary pages and inline event fields remain unchanged. No graph writes, dependencies, schema, RPC or sync changes. Prior uncommitted work is frozen. No commit, archive, sync or next phase.
