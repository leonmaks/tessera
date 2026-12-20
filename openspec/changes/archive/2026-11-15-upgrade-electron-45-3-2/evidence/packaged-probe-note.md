# Packaged runtime probe

pnpm package:desktop completed successfully, creating dist/releases/Tessera-win32-x64 and its ZIP using electron45.3.2. The combined PowerShell command then failed when trimming an empty redirected output from the GUI-subsystem executable; this is not package acceptance or a product crash. The empty packaged-version.log is retained.

The same exact exe/arguments/environment were probed via Node spawnSync with explicit stdout/stderr pipes and a20-second timeout. packaged-version-node.json records status0, stdout45.3.2 and empty stderr. This confirms the actual packaged runtime. No executable or source modification occurred between probes; no retries of a failing product test were used.

The full47-case desktop run preceded rebuilding the distribution, so its packaged case exercised the previous package. After the build, the existing packaged offline restart test was independently rerun on the actual45.3.2 distribution and passed1/1. Initial grep ^packaged: selected no tests because Playwright matches the full path+title; packaged-native.log preserves that selection failure. Correcting only the grep to packaged: offline restart selected the unchanged case; packaged-native-selected.log records1PASS. No product assertion, test source, retry policy or timeout changed between these selection commands.
