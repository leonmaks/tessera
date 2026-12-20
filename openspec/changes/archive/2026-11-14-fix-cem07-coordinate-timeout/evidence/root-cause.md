# CEM07 timeout diagnosis

## Established defect

CEM07's action helper presses Alt+F10 and immediately delegates to groupedControl. main.tsx schedules keyboard opening in requestAnimationFrame. groupedControl's separate aria-expanded read and subsequent real pointer click are not atomic with that callback. When the deferred keyboard opening overlaps this pointer toggle, Table ends closed and the next Columns trigger is hidden. Playwright keeps waiting for visibility until the outer Vitest30000ms test limit. The coordinate calculation itself is not the reproduced defect.

The controlled original-file diagnostic preserves every original assertion, timeout and fixture. Trace call@110 reads false, call@112 toggles the parent, call@114 reads Columns false, and call@116 remains pending with repeated `element is not visible` messages. Final HTML has closed menus. The graph remains at revision6 with the sorted3×2 table after row insertion. Causal trace, original log and event instrumentation are preserved alongside the fresh specific causal recovery review. Transient React aria microtask values do not establish the exact native closing instant.

## Historical evidence and limits

The archived failing verify ran00:52:08–00:55:47Z. Read-only investigation found its fixture graph created00:53:34.436Z, SHA b496789baa07966984d0b171e4f6dca1b94bc8fa481f5bce9f061fe5ec6b94ed. It ends at revision6,00:53:37.284Z, with exactly the same sorted3×2 state and no column insertion. The copy and complete transaction/fact projection are preserved, and the source remained byte-identical after reading.

**A reproduced keyboard-opening/helper-click race explains a30000ms timeout at the same persisted stage as the archived failure; the archived run lacks an action trace, so its exact event ordering remains unproven.** This change repairs the demonstrated race. It cannot retroactively produce the missing historical trace or rule out every alternative historical contributor.

## Minimal repair

After the existing Alt+F10 press, assert that the Table trigger has aria-expanded=true and that the actual Table dialog is visible. Then keep existing real pointer subgroup/action navigation. This is a stronger readiness precondition. No production or general helper change, force/DOM click, sleep, retry, increased timeout, assertion deletion, fixture change or relaxed performance threshold is proposed.

The permanent CEM10 fixture targets only the second Alt+F10 Table-opening callback. It retains that original callback and cancellation, releases it before the old helper pointer click or by a finite250ms fallback when the repaired driver waits, and records exactly-one capture/execution, release reason and ordering. All other frames run normally. CEM10 reuses the entire CEM07 scenario and all coordinate/content assertions, then verifies the scheduler and absence of competing trusted parent clicks. RED must be the hidden-Columns timeout with pointerdown release. Any other result is not accepted as RED and stops progression. GREEN must be deadline release and complete scenario within the same30000ms limit.

## Separate execution-boundary failures

Current C:free0 caused an observer trace-write ENOSPC and sandbox Edge failed before page creation. Neither proves original timeout causation. Their logs remain. Diagnostic and acceptance processes use workspace E: TEMP/TMP and an approved unsandboxed browser launch without deleting inherited data. This environment choice is recorded; no test semantics change.
