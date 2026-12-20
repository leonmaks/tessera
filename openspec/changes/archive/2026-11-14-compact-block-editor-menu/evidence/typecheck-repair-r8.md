# R8 strict test typing repair

R7 focused RTS208/RBT20/RBT26 UI checks passed3/3. Full verify stopped at strict typecheck, before Vitest or performance: the root test cannot resolve a type-only @tiptap/pm/state import installed privately under editor-ui; merged DOM/Node clearTimeout types permit nonnumeric handles while the controlled browser timer map accepts numbers.

Authorize only two new-test repairs in existing scope: replace the unresolvable type-only import with a structural native-state constructor signature expressed through the already resolved RichEditorInstance type; narrow clearTimeout handles with typeof number before accessing the numeric map, while forwarding all handles to the existing native clear function. Actual browser timer IDs remain numbers. No assertion, fixture, budget, timeout, retry, tsconfig, dependency or production change. Strict checking must pass; no suppressions or any casts are permitted.

Preserve the failed typecheck and R7 frozen versions. Repeat focused tests and pnpm typecheck. Fresh read-only PRE recertification must review the concrete test-only changes and unchanged R7 production guard before resuming full acceptance. Existing approved planning intent/scope remains unchanged. All original benchmarks still rerun on the final production freeze. Final POST and archive remain forbidden until all exits pass.
