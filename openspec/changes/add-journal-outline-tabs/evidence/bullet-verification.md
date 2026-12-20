# Journal bullet geometry

The operator measured Logseq 0.10.15 through its live inspector. Its journal bullet measured 6 CSS px at rest and 7.2 CSS px on hover. The visible hover halo measured 14 CSS px. On the preceding Tessera build the corresponding readings were 6.39, 7.67 and 16 CSS px.

The journal renderer keeps its 16 CSS px button and centers the smaller halo with a 1 CSS px inset on each side. The original 1.2 scale produces the hovered dot. The browser regression measures the computed pseudo-element dimensions and transform, inset background size and button layout at two depths. It checks the existing neutral guide width and color, center alignment and the graph revision. The other outline browser cases cover native hover, disclosure, the caret route, actions and tabs.

The CSS scope is limited to three bullet declarations. Reverting those declarations in memory reproduced the preceding reviewed CSS SHA-256 `c3c78bd152f66f0fc595199526cf14bccacbe1da3f173a3f61e0207126e74f44`. The neutral guides and blue path rules are byte-identical.

The desktop build and graceful restart reused the operator's profile. The live inspector in the new instance verified 6 and 7.2 CSS px dots, a 14 CSS px painted halo, a 16 CSS px hit area and a 2 CSS px solid #eceae8 neutral guide. The browser restored the previously active 2026-11-08 journal tab after the measurement on 2026-10-14.

The first parity run timed out in four inherited upstream cases while the final scope scan was active. Its log records 46 passes and no comparison failure. The repeat waited for the scope scan and used one worker with the original fixture and timeout values. It and the full verification ran under AboveNormal launcher priority, as in the final verification of §5 on this host.
