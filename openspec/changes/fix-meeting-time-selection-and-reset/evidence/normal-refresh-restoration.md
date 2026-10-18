# Normal application refresh and draft restoration

Completed 2026-10-18 after independent POST PASS and actual `pnpm phase:post` PASS.

The immutable `normal-draft-handoff.json` was preserved unchanged. The normal Tessera window86249296 was closed with ordinary Alt+F4, absence was confirmed through a fresh native window inventory, and the reviewed desktop build was launched with its normal profile. Fresh inventory selected exactly one Tessera window460788 on journal2026-10-14. No forced termination or profile replacement was used.

Native UI restored the four literal drafts below. Close retained each draft. The first three reversed same-day pairs were rejected by local validation before Close; the valid fourth pair was never submitted. No normal-app reset button was activated.

| Block | Retained raw start/end | Duration | Saved summary after Close |
| --- | --- | --- | --- |
| Пример вложенного | 09:00 / 02:30 | 30 | 02:00 — 02:30 |
| Вложенный 2 | 12:45 / 10:45 | 60 | 09:45 — 10:45 |
| Вложенный 3 | 05:30 / 01:00 | 30 | 00:30 — 01:00 |
| Блок с длинным названием | 09:30 / 10:00 | 30 | Указать время |

The fifth meeting stayed09:15 —10:45. No type/content/children edit was performed. Restoration used only observed native UI fields/buttons; no direct graph/file writes or stale03:09–02:10 replay.

Observed behavior in the normal built UI: entering start09:00,12:45,05:30 derived end09:30,13:45,06:00 respectively before restoring each raw invalid end. In the empty fourth form, activating minute30 without activating hour09 produced09:30 —10:00. Its Close retained the draft and left the saved summary undefined. Form errors appeared inside the open invalid forms and disappeared from the closed block footer. Final screenshot showed all five original saved summaries, the new reset crosses on the four saved meetings, and no leaked validation message. The normal window remains open with the forms closed.

Reset persistence/atomicity/retry/undo and keyboard focus were verified in isolated browser and offline desktop tests, not by deleting user metadata in the normal profile.
