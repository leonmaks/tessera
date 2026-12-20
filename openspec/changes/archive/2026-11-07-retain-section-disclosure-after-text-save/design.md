## Context

The existing preference associates local section paths with a fingerprint of an exact document key. The draft adapter normalizes editor node forms, while `parseRichDocument` supplies schema defaults such as `content: []` on empty paragraphs. The renderer currently fingerprints the former and the graph publishes the latter.

## Decisions

1. Derive every disclosure document key through the existing strict rich-document schema, after the existing editor-to-canonical conversion where applicable. Use stable JSON of the parsed value in memory and retain the existing opaque fingerprint format in the profile.
2. Read and write keys using the same helper, including the active draft and read-to-edit seed. An invalid document supplies no key. A genuinely different canonical document retains its own defaults.
3. Migrate a matching preference during a text edit. An explicit editor toggle can establish a preference for the active pass. Typing in a pass with only saved defaults or an automatically expanded new section does not create a preference by itself. This preserves the existing fresh-mount default for insertion.
4. No change to graph mutation order, draft recovery, section path mapping, or profile storage format. Existing matching preferences remain usable.

## Verification

Before production reproduce the mismatch with an empty canonical row and with an actual nested body edit that adds a trailing empty paragraph. Cover explicit confirmation and autosave, unchanged saved open attributes, exact worker document and revision, open/closed nested siblings and reload. Run focused Vitest, Chromium, Cucumber, full verification and pinned parity. Repeat the scenario in the normal Tessera profile, then restore the original document and preference with revision guards.
