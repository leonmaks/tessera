# Stage 2 usability protocol

The CX scores in design.md are prioritization forecasts, not measured customer outcomes. This script is ready for moderated validation; no participant study has been conducted by this change.

Recruit 8–12 people who regularly maintain rich tables, including keyboard and zoom users. Use isolated sample graphs with a page, a journal basic block, an owned event, a matrix and duplicate tables. Do not use customer content. Counterbalance task order and repeat key tasks at 360/1280 CSS px and zoom 0.5/1/2.

| Task | Observable success | Measurements |
|---|---|---|
| Sort a marked numeric column; Undo after saving | Whole rows move, headers stay; prior typing survives | Completion, time, wrong-column attempts, perceived confidence |
| Apply two filters and correct an invalid date | AND result/count correct; prior view survives invalid input | Completion, time, corrections, understanding of local scope |
| Recover a zero-result view | Clear filters / Show all found without entering hidden data | Recovery time, help requests, accidental content changes |
| Hide and restore a column / row | Other filters and pins retained | Discoverability, action count, restoration errors |
| Pin top and left, scroll a matrix | Headers identify cells; one semantic table and readable focus | Misread cells, horizontal/vertical navigation time, keyboard obstacles |
| Copy visible vs full data | User predicts which hidden values are included | Correct choice, accidental disclosure, rich-content preservation |
| Restart and encounter an external replacement | Own settings restore; foreign geometry is shown fully with a reason | Surprise, trust, recovery time, understanding of device-local state |

Before each task collect expected behavior; after it collect ease and confidence on 1–5 scales. Log critical errors separately (lost data, unintended saved order, hidden-cell mutation, clipboard misunderstanding, unrecoverable empty view). Compute completion rate, median task/recovery time, errors per task and ease/confidence distributions. Report sample size and uncertainty; do not convert forecasts to measured CX without participant evidence. Revisit P1/P2 priorities using observed frequency and severity. Release acceptance still requires the automated safety, accessibility, lifecycle and frozen performance exits.

Proposed moderated pilot goals (not measured results): ≥90% independent completion of core sort/filter/recovery tasks, zero critical data errors, at most three direct actions for sort/hide after opening controls and at most five for one filter, median empty-result recovery ≤15s. Failure should drive another usability iteration rather than relabel the forecast as measured CX.
