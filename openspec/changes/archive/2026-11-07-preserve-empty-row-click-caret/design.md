## Decisions

1. Capture a transient row address on pointer activation before unmounting the reader. It contains a direct section path, a supported textblock ordinal or section-title slot, and an inline offset. Use the same exact block document guard as other reader handoffs. The command and session logical offset remains numeric.
2. Annotate each supported textblock with blank-line potential with its row address. At the pointer hit, walk only that textblock's text and breaks. Consecutive stored breaks identify distinct rows. A decorative final break reserves a visual line and adds zero to the inline offset. Match a blank break's DOM line bounds using `getBoundingClientRect`. The bare-text projection can resolve its native text hit at a newline or paragraph separator directly.
3. At editor mount, resolve the address within the matching ProseMirror textblock. Confirm that the offset is an empty line boundary. Direct section path ordinals count unsupported fallback section slots consistently. Unsupported or unresolvable targets follow the existing focus path. An initial pointer address is consumed once.
4. Pointer placement itself changes presentation only. A following keystroke uses the existing editor and graph save path. Blank-line geometry and existing disclosure controls are unchanged.

## Verification

Before implementation, freeze BDD, focused unit and physical Chromium RED, then obtain fresh PRE and machine PRE. Cover multiple consecutive blanks, an empty paragraph, raw text, a nested Heading 2 title and nested body. Confirm saved insertion belongs to the exact clicked line and adjacent content stays intact. Run focused and adjacent Chromium, Cucumber, full verification and pinned parity, then build and check a normal-profile click without changing graph content.
