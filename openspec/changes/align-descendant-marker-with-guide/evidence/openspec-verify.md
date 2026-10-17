# OpenSpec Verify

Active change align-descendant-marker-with-guide, phase07. Clean-start baseline f82faac677eae32ff052349db8f6c5adbdaec195 remains frozen. Prior menu/footer/metadata implementations are read-only dependencies. Source/tests frozen for POST.

## Requirement mapping
The sole production change is CSS footer left padding8px→2px. With an11px decorative triangle its painted horizontal center is parent-left+7.5px, matching the existing child-level1px rule centered at parent-left+7.5px. No icon/guide/indent/JS changes; footer20px, right labels, vertical placement, native summary input, graph metadata and document behavior stay unchanged.

Smallest real-browser regression measures each marker's actual scaled pseudo-element width against its own child's rendered guide center at three parent depths. It checks open/closed, read/edit, shown menu, manual resize and zoom1/1.3, retained editor identity and unchanged full graph snapshot/timestamp labels. Leaves remain marker-free. The superseded8px inset assertion is replaced per PRE by containment and exact guide-axis equality, not a weakened tolerance. Screenshots independently inspected: descendant-axis-1.png and descendant-axis-1.3.png visibly match the requested axes.

## Actual verification
- Fresh PRE and machine-pre.log:PASS before tests/CSS.
- browser-red.log:expected6px alignment failure before CSS (357.5 vs351.5). browser-green.log:2 focused PASS after CSS with unchanged precision.
- regressions.log:49 real browser checks PASS, retries0, covering basic blocks, heights, menu, browser worker and OPFS timestamps.
- bdd.log:1 scenario3 steps PASS, delegated to the real-browser alignment interactions.
- verify.log:145 files636 tests PASS, including boundaries/specs/safe gate/typecheck. Uses established process PATH for D:/Program Files/Git/usr/bin and VITEST_MAX_WORKERS=2; no seed/fixture/timeout changes.
- parity.log:21 files41 tests PASS. Existing test-double and compatible:false qualifications remain; this is not upstream visual equality for an operator-defined layout.
- openspec-all.log:41 items PASS,0 failed.
- build.log:desktop local build PASS; no release packaging or publication.
- diff-check.log:CRLF-aware source whitespace PASS; only normal line-ending conversion warnings. safe-audit.log PASS.

No unresolved required failure or architecture change. Fresh independent POST and actual machine POST remain the final transitions. No archive, commit, main-spec sync or next phase authorized.
