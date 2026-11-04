# Normal application refresh — 2026-10-18

Subsequent explicit operator request authorized refreshing the normal app while preserving current drafts. No implementation, test, reviewed source or historical evidence was changed.

Fresh native UI inspection selected the existing normal window460788 on journal2026-10-14. Each current meeting/task form was observed and closed without submitting. Current state differed from the old change's handoff: the first nested meeting is now saved12:30–13:00, the second nested block is a task with empty dates, and the long and multiline meeting blocks have empty times. Those newer operator changes were retained; historical draft values were not replayed. The only non-empty unsaved current-kind range was Вложенный3:05:30–01:00, duration30, versus saved00:30–01:00.

The fresh five-form handoff, including raw native accessibility observations, was written to normal-refresh-handoff.json before closing. The app exited normally through Alt+F4 and absence of its old window was confirmed. The reviewed existing desktop build was launched with the ordinary profile. A subsequent ordinary launch revealed the running single instance; no force termination, profile replacement or direct graph write occurred. Fresh selection found window78649428 on the same date, showing the new ellipses and AltShift hints.

Restored the exact05:30–01:00 range through native input fields, then Close without submitting. Reopening independently showed the same two values and duration30; Close again left saved00:30–01:00 intact. The saved12:30–13:00, task kind/empty dates, other empty times, block text and descendants remain visible unchanged. All text had a quiet saved status before close; normal shell close used its existing flush path.

The ellipsis menu opens and displays all8 commands with exact shortcut hints. It is left open on Вложенный3 for the operator to inspect. No structural, delete, reset, undo or metadata-save command was executed in the normal profile. A native automation ShiftF10 injection did not visibly open the menu; this probe is inconclusive and is not relabelled as a passing normal-profile key check. Existing accepted browser and isolated built-desktop shortcut tests remain separate. normal-refresh-verification.json records the observed draft reopen and final menu tree. The app remains open.

normal-refresh-audit.log records the subsequent safe phase/evidence audit. Operational archive and next phase remain disabled; this request does not commit or archive changes.
