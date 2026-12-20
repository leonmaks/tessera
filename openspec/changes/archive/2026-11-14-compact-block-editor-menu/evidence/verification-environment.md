# Host verification environment
Use VITEST_MAX_WORKERS=1 to avoid native-oracle memory contention. Existing portable-launcher tests search C:/Program Files/Git/usr/bin/sh.exe and then sh on PATH; this host installs Git on D:/Program Files/Git, whose cmd directory alone was on PATH. Three existing Linux-launcher tests therefore failed before reaching any launcher behavior. Prepending D:/Program Files/Git/usr/bin for the verification process makes all six unchanged launcher tests pass. No application, launcher, fixture, timeout or test assertion was changed for this environment repair.

An unrelated node job outside this workspace was also observed consuming CPU during benchmark diagnosis; it was left untouched. Performance evidence and its unchanged budgets remain separately recorded.
