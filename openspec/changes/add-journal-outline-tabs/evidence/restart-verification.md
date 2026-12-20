# Journal tabs across restarts

The renderer stores the ordered IDs and optional active ID in the current graph's preference. Startup resolves them against the latest snapshot after session recovery. A block's current containing day determines the address. The selected ID and order restore on a default launch into the journal. Explicit addresses and the remembered non-journal section retain startup priority.

The original outline review describes behavior before this follow-up. This extension adds a renderer preference in local storage. The existing graph persistence and editor draft format still apply.

The focused unit test checks round trips, graph isolation, duplicate and malformed IDs. Playwright covers selecting a day or block before restart, respecting explicit addresses, closing tabs and deleting their targets. The tests compare graph revisions before and after restoring the view. Electron exercises a normal window close followed by a new process using the same profile.

The workflow captured RED in `restore-unit-red.txt` and `restore-browser-red.txt`. The latter reproduced the initial behavior where relaunch showed only the current day. `restore-browser-final.txt`, `restore-desktop-final.txt`, `restore-bdd.txt`, `restore-parity.txt` and `restore-verify.txt` record the follow-up checks. The upstream editor comparison still uses its existing pinned evidence. Tab persistence is an explicit Tessera requirement covered by the browser and desktop suites.

The first follow-up reviewer found that a completely invalid stored list could look like an explicit empty list. The regression in `restore-malformed-red.txt` captures the distinction. The repaired browser case checks that a default launch still opens the remembered day when the separate tab preference is invalid. The full run was restarted after this repair.
