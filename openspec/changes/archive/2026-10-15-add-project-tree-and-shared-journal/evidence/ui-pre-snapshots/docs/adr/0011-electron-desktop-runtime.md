# ADR-0011 — Electron as the desktop runtime (chosen over Tauri)

Status: Accepted

The desktop client uses Electron (Chromium + bundled Node.js) instead of Tauri (system webview + Rust). This supports the requirements of the rich block editor and the workspace's verification pipeline.

Rationale (driving requirements):

- Rich-editor determinism. The block editor depends on predictable selection, IME, cursor, drag-and-drop and redraw behavior. A bundled Chromium provides identical behavior on every certified OS; a system webview (WebKit/WebView2) varies by platform and introduces editor/parity risk.
- Node for the graph worker. The authoritative graph worker and Datalog-style queries live in Node/TypeScript and open SQLite directly. Electron gives the worker a full Node.js runtime without re-encoding domain logic in Rust behind a foreign IPC boundary.
- Test pipeline. Playwright Electron is a first-class target already wired in this workspace (`playwright.electron.config.ts`, `test:desktop`, `test:e2e`). Differential/parity and cross-shell E2E depend on that path; Tauri has no comparable mature runner here.
- Closeness to the reference oracle. Upstream Logseq is an Electron application; the same runtime minimizes behavioral drift for the compatibility oracle.

Consequences:
- desktop distribution is larger (~100 MB+) and uses more memory than a Tauri build;
- the desktop host is an authenticated loopback graph process, not an embedded Chromium renderer with raw SQLite access (see ADR-0001, ADR-0002);
- Tauri would be reconsidered only for a different priority (bundle size, memory ceiling, or stricter WebView2/WKWebView feature surface) and via an OpenSpec decision per the phase-quality gates.

Scope: this decision is recorded as architecture documentation for the `electron-desktop-client` change; it is not an active OpenSpec change by itself.