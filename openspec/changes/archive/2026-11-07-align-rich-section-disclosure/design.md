## Context

The reading surface renders native details and summary. The editing surface uses a separate labelled button with a view-local open class. The editor currently adds both section padding and body padding, and draws a permanent outer border.

## Decision

Use a common CSS section gutter across the two DOM shapes. The supplied 24 by 24 SVG geometries are decorative masks with currentColor; the reading summary suppresses its native marker and the editing button drops its text triangle. Closed/open selectors derive from the actual native or editor state. An open-only pseudo-element draws the line below the icon using the same center axis. A single left inset on each section aligns the start of the title and body before explicit paragraph alignment, and each nested section gets its own gutter. Keep vertical body spacing and existing focus handling.

Extend the native summary's hit box over the full icon gutter while offsetting its text back to the shared content edge. A direct mouse click on the painted icon must toggle only the section, just like the edit button or a keyboard activation.

Browser acceptance checks the actual painted circle, strokes and guide pixels, rail presence and geometry, title/body text origin, native keyboard toggles, per-level independence and an unchanged authoritative snapshot. Compare rendered text typography and geometry, section placement relative to the rich block and both icon/rail geometries before and after entering the editor. Give editable and readable ordinary blocks containing sections the same right-side space where the block controls sit, so their text wrapping width matches. Journal basic blocks already share this space. The transition scenario uses matching expanded state seeded by the saved document. This is a shared formatting contract; the existing local disclosure lifecycle is unchanged. The pinned graph parity suite checks the existing disclosure and graph semantics; the new icon design is an operator presentation choice.
