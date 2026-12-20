# Native undo feasibility before PRE R2

Pinned upstream: be800f171172c259d4dd942346e4d247a0783738. Sources were not modified. The existing upstream test suite was compiled, rather than copying or mocking its undo implementation.

Runtime: portable Temurin JRE 21.0.13+9 in ignored `.reference/tools/java21`, SHA-256 and official package URL in java21-package.json. Existing ClojureTools and pinned Maven dependencies, JVM `-Djavax.net.ssl.trustStoreType=Windows-ROOT`; TLS verification remains enabled. Upstream pinned keytar 7.9.0 and better-sqlite3 12.9.0 native binaries were installed from prebuild-install's existing cache in ignored node_modules. No system Java, graph profile, upstream source or project production file was changed.

Compile command (cwd `.reference/logseq`, portable Java first on process PATH): `Invoke-Clojure '-J-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-M:' 'test' '--config-merge' '{:builds {:test {:ns-regexp "frontend.worker.undo-redo-test$"}}}' 'compile' 'test'`.

Result: exit 0; 1309 files, 1308 compiled, 0 warnings, 66.74 seconds. Execution: `node static/tests.js --namespace frontend.worker.undo-redo-test`, exit 0, 29 tests / 167 assertions / 0 failures / 0 errors. Raw results remain in native-compile-r2.log and native-undo-feasibility-r3.log; initial failed Java/native-dependency attempts are retained separately.

This establishes execution feasibility of actual native worker undo and its SQLite client-op history path before PRE. It does not claim completion of the new section-invariant adapter or parity comparison; those remain implementation tasks. Existing native tests themselves include real undo/redo and history application; no inverse transaction or fixture-only provider is labelled native undo.
