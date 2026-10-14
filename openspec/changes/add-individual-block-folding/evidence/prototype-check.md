# Visual reference check

Date: 2026-10-12. Scope: interactive **design reference only**, not the Tessera application, BDD acceptance, upstream parity or PRE/POST phase review.

`visual-prototype.html` is the corrected copy of the previously accepted visual design. Its final behavior folds only a block's own content. No control in this reference changes tree visibility; short parents whose text fits have no right-edge content button. Mixed child preferences remain independent. The existing application tree control is intentionally not simulated by this content-only reference.

Reference source SHA256: `BBC524726D03783E2C16BC990F496147D7CCCB06F47CE87E4C6A5A21C260329D`.

Executed a local headless Edge check against the visualize standalone wrapper, in a fresh temporary browser profile. The script verified short rows, horizontal overflow expansion, rich multi-row expansion, visible nested children before/after parent toggles, unchanged child/grandchild preferences, absence of a short-parent button, own-surface `aria-controls`, native Tab order, Ctrl+Shift+Space, widths 780/360/320px without container overflow and zero script errors. Result: PASS. Screenshot inspected; layouts distinguish the three cases and retain visible descendants below compact parent content.

Host-local executable check:

```powershell
& 'C:/Users/NVISEN/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe' 'C:/Users/NVISEN/.codex/visualizations/2026/10/12/01a13047-5c57-7ef1-badd-070c9f8d0af0/check-tessera-reference.cjs'
```

This script targets the sibling `tessera-individual-block-folding-preview.html` produced by `visualize/scripts/render.py`. It is host-local design QA, not a repository test command or evidence that the planned feature exists in production. Automatic editing expansion and session/worker behavior require the future application tests in `tasks.md`.
