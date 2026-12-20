# OpenSpec verification mapping

| Contract | Implementation | Evidence |
|---|---|---|
| CEM01 complete compact inventory | main.tsx groups and RichTableControls nested groups; original handlers retained | three viewport browser tests inspect every action and native configuration field; old table/section/typography command regressions |
| CEM02 semantic selection and save | existing toolbar handlers, style/font intents, table prepare/run and semantic save queue | selected Alpha formatting, same editor DOM, saved serif; existing command assertions and full native parity |
| CEM03 keyboard and nested Escape | EditorMenuGroup native top-layer popover, labelled trigger, Escape stopPropagation/restore | keyboard-only nested dismissal and unchanged revision test |
| CEM04 viewport and explanation | measured-scale menuPlacement, ResizeObserver, scroll/resize reposition; preserved titles and aria-description | seeded 300-run placement property test, 0.5/1/2 zoom browser test, invalid size cancel, action titles |
| Visible action names and consistent icons | independently authored 16px stroke SVG set; labels from existing accessible names | SSR contract and browser SVG/inventory checks, rendered 360/640/799 screenshots |
| Existing sticky flow/lifecycle | original menu height/caret and editing-pass code retained | 25 existing menu tests PASS |
| Authority and identity | no new commands/state authority, graph writes or document codecs | check:boundaries, typecheck, existing parity and verify |

No persistence, network, domain, parser, schema or architecture decision changed. No upstream implementations were copied. The presentation is the explicit operator layout decision; native parity covers unchanged graph semantics rather than claiming visual parity.

Inherited dirty state is frozen in an exact SHA256 inventory. No recursive archive/evidence copying is performed. The separately reviewed R2 permits navigation-only test helper consolidation, preserving parity source/fixtures and existing expectations.
