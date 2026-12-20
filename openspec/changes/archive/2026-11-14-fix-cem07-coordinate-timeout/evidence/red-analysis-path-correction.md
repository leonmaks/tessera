# Diagnostic analysis helper correction

The first analyse-permanent-red.py execution exited1 before reading trace/state because its diagnostic-* glob also included diagnostic-workspace-temp.log. FileNotFoundError identified that .log as the selected folder. Restrict enumeration to directories; do not alter trace, test, state, assertions or expected RED. This is a new owned analysis helper correction, not a test or application repair. Run the corrected analysis against the same already captured RED; no browser rerun is needed or authorized by this correction.
