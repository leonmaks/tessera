# Diagnostic storage boundary

The unsandboxed original observed scenario exited1 in3274ms during observer context.close/tracing.stop: ENOSPC, no space left on device. Disk inventory then showed C: free0, E: free1,165,983,744 bytes and D: free11,382,923,264 bytes. The trace writer uses system temporary storage; a trace-close error may mask the scenario result, so no UI PASS or product cause is inferred. Preserve the failure log and events. The original historical timeout remains unexplained.

One boundary-corrected diagnostic is authorized by the existing investigation plan: set only child-process TEMP/TMP to a dedicated workspace E: .tmp/cem07-temp directory, retain original source, assertions, timeout and tracing configuration, save a separate log. No inherited data is deleted. This is diagnosis, not acceptance. If this run fails, analyze its trace before further experiments.
