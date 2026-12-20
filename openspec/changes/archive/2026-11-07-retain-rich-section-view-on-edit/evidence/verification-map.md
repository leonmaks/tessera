# OpenSpec verification map

| Scenario | Implementation | Evidence |
| --- | --- | --- |
| RES01-05/06 and RST01 | The web reader captures native open flags for the active document. The editor maps direct sibling paths to ProseMirror node positions at initialization. Native and editor toggles remain local. | RST01 pointer and focus entry with both open and closed overrides, no revision change. Existing legacy and disclosure cases in Chromium. |
| RSD01–03 and RST03 | Shared CSS scales the SVG mask, retains the 24 CSS px editor target and centers the guide on the same axis in both modes. | Browser glyph dimensions, scaled SVG stroke, painted pixels, visible guide, title/body text inset and peripheral pointer/keyboard controls. |
| RST02 | The reader appends a decorative line end where ProseMirror creates a final line box. Pointer offset calculation excludes that line end. | Unit markup and persisted break count, real Chromium selection offset, title/body geometry and sections following terminal blank rows. |
| Phase 07 exit | Renderer-only state handoff and CSS, existing graph client and semantic commands. | Browser worker integration, renderer architecture checks, pinned differential suite, and working-profile Electron verification. |

The normal-profile acceptance recorded the existing section at 104 CSS px in both modes and the nested section at y = 644 CSS px relative to the block in both modes. The icons measured 12 × 12 CSS px and the rendered SVG stroke and vertical guide measured 1 CSS px. The temporary fixture was undone and the original canonical content, text and surrounding graph checked. The final regular window is open on 2026-10-14.

Closure is the remaining process task until the reviewed delta is synchronized and the change relocated. The sync preview preserves all 134 unrelated requirements byte-for-byte. This is a Tessera renderer enhancement. Upstream comparison covers the inherited graph and editor invariants.
