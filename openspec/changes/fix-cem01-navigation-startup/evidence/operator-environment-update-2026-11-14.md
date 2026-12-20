# Operator-reported environment changes

Recorded on 2026-11-14 during the original-command V9 diagnostic, from the operator's replies in this chat.

- In response to what changed after the original CEM01 failure: `была очистка места на C:`.
- Additional statement: `Был также очищен кэш npm.`
- Asked whether this included node_modules, node_modules/.vite or pnpm store: `Только npm-кэш`.

These are operator observations, not measured historical disk/commit values. No exact cleanup time, command, number of reclaimed bytes, historical paging-file size, or historical renderer memory/profile was supplied. The last reply limits the reported cache cleanup to npm; it does not establish that no unrelated environment change occurred.

## Implications for the experiment

The original application/test sources and launch arguments can be restored. The pre-cleanup host state cannot be recovered from these statements or from a successful post-cleanup run. Do not fill the system disk or exhaust system commit to manufacture a timeout. There is no source repair or causal acceptance claim from this environmental intervention.

The local package.json runs the installed node_modules Playwright/Cucumber entry points; the recorded pnpm wrapper dispatches its installed pnpm executable. The Vite global setup imports the installed Vite library and creates the development server. These observed entry points do not perform npm install or npm exec/npx. This is evidence against a direct npm package-cache read in this startup path, not a complete historical process/file-access trace.

The npm cache is distinct from Vite's optimized dependency cache. npm's primary documentation describes _cacache as a cache of downloaded/package-related data and explicitly discusses clearing it to reclaim disk space: https://docs.npmjs.com/cli/v11/commands/npm-cache/ (read 2026-11-14). No corruption of installed dependencies is established by the cleanup statement.

The current host snapshot in memory-exhaustion-forensics.json records an automatically managed C:\\pagefile.sys. Microsoft's documentation says commit limit can change with page-file size, and automatic page-file growth depends on available volume space. Therefore disk pressure limiting commit growth is a plausible mechanism, not a demonstrated cause of the old renderer timeout. Missing historical contemporaneous counters/process attribution remain decisive limitations.

Primary API sources read 2026-11-14:

- https://learn.microsoft.com/en-us/windows/win32/api/psapi/ns-psapi-performance_information
- https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/how-to-determine-the-appropriate-page-file-size-for-64-bit-versions-of-windows

CommitPeak is since boot, not the peak of CEM01. A sampled positive commit headroom cannot exclude shorter excursions or prove historical availability.
