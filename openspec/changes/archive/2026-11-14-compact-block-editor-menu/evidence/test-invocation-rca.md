# Test invocation root cause
The host pnpm forwarding preserves a literal `--` in script argv. Vitest/Playwright then ignored the requested narrow selection and began full suites in the restricted environment. These runs were interrupted; their unrelated permission failures are not behavior red evidence. No production edits occurred before the focused reruns.

Use direct node entrypoints or pnpm script arguments without the extra `--`. Focused unit-red failed on the missing new module, and focused real-browser CEM03 failed on the absent Table group, before production code. Browser execution requires the approved local-process sandbox override. Future full verify/parity runs use their named scripts without extra arguments.
