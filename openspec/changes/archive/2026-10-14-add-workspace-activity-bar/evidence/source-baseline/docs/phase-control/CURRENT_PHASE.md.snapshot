# Tessera Phase Control

# Bootstrap change `phase-quality-gates` was archived on 2026-09-29 by explicit
# operator exception; see its evidence/operator-archival-decision-2026-09-29.md.
# The machine phase:post result for that bootstrap change remains FAIL by design
# (missing PRE report, reviewer below tier 4) and is retained as honest evidence.
# CI keeps using audit mode only.
#
# Since 2026-09-29 the review policy allows a single-model stack (DeepSeek tier 3)
# to both implement and validate a phase in a fresh read-only context; see
# openspec/changes/archive/2026-09-29-harden-phase-gates/evidence/operator-self-review-decision-2026-09-29.md.
#
# `harden-phase-gates` was archived on 2026-09-29 (operator exception, parity env-blocker);
# see openspec/changes/archive/2026-09-29-harden-phase-gates/evidence/operator-archival-decision-2026-09-29.md.
# Its machine phase:pre and phase:post both passed GATE_STATUS: PASS under the revised policy.
#
# `import-export` (Phase 08) was archived on 2026-10-07 after a green machine phase:post
# (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-07-import-export/evidence/post-implementation-gate.json.
# Control hands off to `complete-roadmap-features` as the active carrier for Phase 09.
#
# This repository is locked for handoff. No product implementation is authorized
# until the active change records an eligible PRE PASS.
#
# On 2026-10-07 control hands off to `phase-10-plugin-compatibility` as the
# active carrier for Phase 10 (plugin compatibility). The previous carrier
# `complete-roadmap-features` (Phase 09) had all its own tasks closed with two
# preserved environment blockers (UPSTREAM_PARSER_ORACLE_MISSING, cross-shell
# chromium) recorded in the verification ledger; see its 9.3 archive decision
# and `openspec/changes/phase-10-plugin-compatibility/evidence/handoff-pre-decision-2026-10-07.md`.
#
# `phase-10-plugin-compatibility` (Phase 10) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see openspec/changes/archive/2026-10-07-phase-10-plugin-compatibility/evidence/post-implementation-gate.json.
#
# On 2026-10-07 control hands off to `phase-11-desktop-cli-runtime` as the
# active carrier for Phase 11 (Desktop/CLI runtime). The handoff planning
# checkpoint (proposal, delta desktop-cli-runtime spec, design, tasks) is
# committed; see
# openspec/changes/phase-11-desktop-cli-runtime/evidence/handoff-pre-decision-2026-10-07.md.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-11-desktop-cli-runtime` (Phase 11) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see openspec/changes/archive/2026-10-07-phase-11-desktop-cli-runtime/evidence/post-implementation-gate.json.
#
# On 2026-10-07 control hands off to `phase-12-rtc-sync` as the active carrier for
# Phase 12 (RTC/sync). Phase 12 formalizes and archives the already-implemented
# ordered-sync capability carried forward through `complete-roadmap-features`
# (tasks 8.1/8.2, tagged `@phase-12`): sync-protocol/client/runtime with ordered
# server `t` positions, stale push/rebase/retry, ephemeral presence, snapshots and
# checksums, and partial-success reporting. The `sync` and `rtc-sync` main specs
# already encode the Phase 12 contract, so this change is `skip_specs: true`.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-12-rtc-sync` (Phase 12) was archived on 2026-10-07 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model
# policy; see
# openspec/changes/archive/2026-10-07-phase-12-rtc-sync/evidence/post-implementation-gate.json.
# Control is now locked for handoff to Phase 13 (remote-api). The next phase SHALL
# NOT start automatically: it requires a separate handoff checkpoint that opens
# the Phase 13 OpenSpec change and records a valid PRE PASS.
#
# On 2026-10-07 control hands off to `phase-13-remote-api` as the active carrier
# for Phase 13 (Remote semantic API and hardening). The transport-neutral
# fail-closed semantic gate (`createRemoteApi`, `packages/remote-api`) is already
# green via `complete-roadmap-features` tasks 8.3/8.4/8.5 (tagged `@phase-13`);
# this change ships the missing versioned HTTP transport (`POST /api/v1/graph`), a
# served OpenAPI contract, and OpenAPI/contract + security-failure tests that close
# the Phase 13 roadmap exit ("OpenAPI/contract tests"). The `remote-semantic-api`
# main spec gains an ADDED "Versioned HTTP transport" requirement.
# No implementation is authorized until this change records an eligible PRE PASS.
#
# `phase-13-remote-api` (Phase 13) was archived on 2026-10-07 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model
# policy; see
# openspec/changes/archive/2026-10-07-phase-13-remote-api/evidence/post-implementation-gate.json.
# The `remote-semantic-api` main spec absorbed the ADDED "Versioned HTTP transport"
# requirement (specsUpdated: 1 added).
#
# Status of the 13-phase implementation roadmap: all 13 phases' implementation code
# is delivered and each phase carrier is archived. This is NOT a claim of full
# upstream-execution qualification: the ledger's roadmap inventory still lists an
# open exit gate per phase, most with only test-double/source-inspection evidence
# (`compatible: false`), and the upstream-execution requirement remains non-executable
# for the closed realtime/service adapter surfaces. Two environment blockers remain
# unresolved and are preserved as gates, not relabelled as compatibility: Phase 03
# `UPSTREAM_PARSER_ORACLE_MISSING` and the `cross-shell.spec.ts` chromium dependency.
# The `complete-roadmap-features` carrier (Phase 09) therefore remains ACTIVE and is
# NOT archived until those blockers are resolved (fresh phase:pre/phase:post would then
# be required).
#
# On 2026-10-07 the operator decided to extend the roadmap with Phase 14 (rich block
# editor core, J01 contract delta) over the already-implemented Phase 07 rich-block
# editor. This is a narrow honest delta: unknown-node opaque persistence, codec
# round-trip losslessness, editor-adapter logical selection mapping by ID/position,
# and an explicit block-tree vs inner-content separation contract. It does not
# re-create existing rich-content handling. Control hands off to `phase-14-rich-block-editor-core`
# as the active carrier for Phase 14. No implementation is authorized until this change
# records an eligible PRE PASS.
#
# `phase-14-rich-block-editor-core` (Phase 14) was archived on 2026-10-07 after a
# green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the
# single-model policy; see
# openspec/changes/archive/2026-10-07-phase-14-rich-block-editor-core/evidence/post-implementation-gate.json.
# The `editor-ui` and `parser-references` main specs absorbed the ADDED requirements
# (opaque persistence, codec losslessness, logical selection; inner list markers and
# code fences stay block content — specsUpdated: 4 added). Phase 14 is the final phase
# of the roadmap (13 phases + the operator-extended Phase 14); no Phase 15 is authorized
# and no next change is open. Following the Phase 13 archive precedent (875b025), control
# returns to HANDOFF_REQUIRED with ACTIVE_CHANGE still naming the archived change; in this
# terminal state `check:phase-gate` reports FAIL only because the archived change no longer
# lives under openspec/changes/ — an expected state, not a Phase 14 regression.
#
# On 2026-10-07 the operator closed every remaining active historical change (carriers outside
# the current Phase 14 control) by operator archival decisions, documented in each change's
# evidence/operator-archival-decision-2026-10-07.md:
#   - fix-global-spec-validation   (doc-only; skip_specs)
#   - complete-roadmap-features   (overturns task 9.3 "keep ACTIVE"; two env gates preserved)
#   - working-editor              (delivery task 3.1 completed+evidenced)
#   - electron-desktop-client     (exit-audit task 5.2 completed+evidenced)
#   - restore-upstream-parity-oracles (operator exception: DB half real compatible:true;
#     parser half deferred/unimplementable, archived --skip-specs so the unfulfilled
#     'Pinned parser reference oracle' requirement is NOT synced into a main spec)
# openspec/changes/ now holds only archive/ plus one planning handoff: `restore-parser-oracle`
# (the deferred parser-half of the parity oracles, opened 2026-10-07 as a draft only). It has open
# tasks, is NOT an active carrier, authorizes nothing, and will not start until the Maven/PKIX
# environment blocker is resolved. The two environment gates (UPSTREAM_PARSER_ORACLE_MISSING,
# cross-shell.spec.ts chromium) remain OPEN and are recorded in docs/source-map.md +
# docs/VERIFICATION-LEDGER.md; closing the carriers did not mark them resolved. Phase 15 is not
# authorized; ACTIVE_CHANGE still names the archived Phase 14 change, so the machine phase-gate has
# nothing runnable to check (check:phase-gate FAILs on "active OpenSpec change does not exist") — the
# expected terminal end-of-roadmap state.
# On 2026-10-07 the operator chose the release-scope qualification path over the long-tail
# upstream-qualification path, and control hands off to `qualify-release-scope-evidence` as the active
# carrier with ACTIVE_PHASE CONTROL (cross-phase harness/evidence work; the CONTROL phase value and its
# DeepSeek policy precedent is the archived `harden-phase-gates` change). The carrier closes the last red
# executable gate — the `@electron-desktop` cross-shell acceptance, red since task 7.3 because
# `tests/desktop/cross-shell.spec.ts` launches a Playwright-bundled Chromium that this host cannot download
# (`%LOCALAPPDATA%\ms-playwright` holds only `.links`) — by resolving the web engine explicitly
# (`TESSERA_BROWSER_CHANNEL`, default `msedge`; the same installed-Edge approach `playwright.config.ts` already
# uses for `tests/e2e`, where the channel is hardcoded rather than read from the environment — that config is
# outside this change and was not modified) and failing loudly when no engine resolves instead of skipping.
# It additionally repairs the
# evidence-documentation drift: `docs/COMPATIBILITY-MATRIX.md` still carries the 2026-09-15 note claiming zero
# verified upstream parity fixtures while the ledger records three real `upstream-execution` rows
# (`properties-classes`, `tasks-journals`, `query-engine`), and adds the missing Phase 10–14 sections plus a
# per-level release-scope record. This carrier creates NO new upstream-execution evidence and relabels
# NOTHING: `UPSTREAM_PARSER_ORACLE_MISSING` stays open and carried by the still-blocked
# `restore-parser-oracle` planning handoff, and the recorded non-executable exits of Phases 08 and 10–14 stay
# open exit gates. No implementation is authorized until this change records an eligible PRE PASS.
#
# `qualify-release-scope-evidence` (CONTROL) was archived on 2026-10-08 after a green machine
# phase:post (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-08-qualify-release-scope-evidence/evidence/post-implementation-gate.json.
# All three capabilities synced (+4 added / ~1 modified / -1 removed; the retired Enter-split requirement was
# visibly removed, not swallowed). The end-of-roadmap terminal FAIL state resumed afterwards — ACTIVE_CHANGE
# naming the archived change — and stood until the next handoff below.
# On 2026-10-08 control hands off to `fix-interior-edit-linebreak` as the active corrective carrier for the
# open finding `TESSERA-INTERIOR-EDIT-LINEBREAK` (docs/VERIFICATION-LEDGER.md open-findings table). The
# operator decision of 2026-10-07 recorded the finding without repair and required exactly this dedicated
# product change; the defect was re-confirmed live on 901be5f during planning (interior Delete at a
# DOM-proven caret persists an extra line break; byte-exact transcripts in the change proposal).
# `fix-interior-edit-linebreak` was archived on 2026-10-08 after a green machine phase:post
# (GATE_STATUS: PASS, archiveAllowed: true) under the single-model policy; see
# openspec/changes/archive/2026-10-08-fix-interior-edit-linebreak/evidence/post-implementation-gate.json.
# The editor-ui spec synced ~1 modified (the MODIFIED `Local editor persists actual text and structure`
# requirement now carries both new scenarios); the `Keyboard editing` scenario stayed intact. The change
# closed `TESSERA-INTERIOR-EDIT-LINEBREAK` in the ledger's repaired-findings record (fix 5222c03, red
# baseline 4d45b2c). The end-of-roadmap terminal FAIL state now resumes — ACTIVE_CHANGE naming the archived
# change — and is unrepaired per the established terminal-state rule; `restore-parser-oracle` remains the
# only planning handoff, carrying `UPSTREAM_PARSER_ORACLE_MISSING`.
# On 2026-10-08 the operator directed a corrective batch over the editing surface and explicitly chose
# the standard carrier path (OpenSpec change + fresh PRE review) instead of unauthorised direct edits.
# Control hands off to `fix-rich-save-boundary-and-layout` as the active corrective carrier for the defects
# whose mechanism is already pinned by executed evidence on 3ffb016:
#   (a) the editor can produce marks the canonical document rejects — measured `link`/`code` PARSE=rejected
#       ("Invalid rich block document: content.0 Invalid input"); `block.content.set` calls parseRichDocument
#       inside the command handler (packages/graph-worker/src/editor-runtime.ts:88), so the commit is rejected
#       forever, the close handshake reports { dirty: true, saved: false } (apps/web/src/main.tsx:116),
#       closeDecision returns false (packages/desktop-cli-runtime/src/desktop-policy.ts:6-10) and
#       requestClose() returns at apps/desktop/src/main.ts:43 while the dialog itself never states the reason
#       (:40) — the renderer does show a raw role="alert" and "Не сохранять" still works, which is exactly why
#       this is repairable reporting plus a schema/extension mismatch rather than a lost-data bug. This is the
#       operator-reported "Сохранить does not close the app".
#   (b) opaque node kinds lose their descendant text because renderBlock returns "" for unknown types
#       (measured: bulletList PARSE=accepted with PLAINTEXT=[]), so the toolbar's own list control empties
#       :outliner/content, search and the read-only view.
#   (c) `.block-row.max{position:fixed;inset:0;z-index:50;align-items:center}` has no overflow anywhere in the
#       subtree: an expanded long block is clipped top and bottom with no scroll possible, the page chrome is
#       covered, and the format toolbar at top:-38px buries the collapse control off-screen.
#   (d) the page column is capped by .document{max-width:910px} and .block-row.max .rich-block-wrap{max-width:920px}.
#   (e) the journal day title is built with toLocaleDateString('ru-RU', … long …) (apps/web/src/main.tsx:81);
#       openspec/specs/tasks-journals/spec.md permits any presentation because identity stays canonical by date.
# Deliberately deferred to a SEPARATE follow-on handoff, not widened into this one: debounced autocommit of
# drafts and draft persistence, window bounds / last page / focus / selection restore, Ctrl+wheel zoom and a
# settings store (these need a desktop-cli-runtime delta and a new settings surface), and the rich-fidelity
# feature set (rich render of read-only blocks, markdown on paste, tables, link as a rich-document entity,
# GFM output of documentToMarkdown). The save/cancel/discard close choice is NOT removed: desktop-cli-runtime
# still requires it and this carrier keeps it as a safety net while making a refused close explainable.
# On 2026-10-08 control briefly activated `harden-review-tier-2-eligibility` (ACTIVE_PHASE CONTROL) — a process-control
# carrier on the operator decision «Объём правки: Глобально, все фазы»: `PHASE_POLICY[*].review` (all phases and CONTROL)
# dropped from DeepSeek tier 3 to Qwen tier 2, the highest class a reviewer on this host honestly self-attests, because two
# preserved fresh read-only PRE attempts for this carrier showed no honest reviewer could meet the old tier-3 wall. It was
# archived on 2026-10-08 after a green machine phase:post (GATE_STATUS: PASS; POST round 1 was an honest FAIL on procedural
# bookkeeping MUST-FIX items that were repaired inside the permitted boundaries before round 2 issued POST PASS); see
# openspec/changes/archive/2026-10-08-harden-review-tier-2-eligibility/evidence/post-implementation-gate.json. The
# phase-quality-gates main spec absorbed +1 added / ~1 modified (verbatim-checked). This restoration is that carrier's
# task 3.3 sequencing: ACTIVE_CHANGE returns with the scope sections restored verbatim from adf941b, REVIEW_MODEL
# re-recorded at the honest tier-2 class, and a freshly measured BASE_COMMIT covering the archived policy history; the
# global review-floor edit is covered by PROCESS_CONTROL_SCOPE of that archived carrier and needs no repeat PRE here.
# On 2026-10-08, following the operator directive «открывай handoff desktop-cli-runtime по требованиям 4 и 6»,
# control hands off to `add-autosave-session-restore-zoom` as the active corrective carrier for the two product
# expectations the archived fix-rich-save-boundary-and-layout carrier explicitly deferred (its Explicitly-out-of-scope
# record and this file's terminal note): promptless immediate saving with one-to-one session restore after close and
# OS reboot (requirement 4), and Ctrl+wheel zoom with persisted settings (requirement 6). The carrier removes the
# save/cancel/discard close confirmation via a registered breaking product decision recorded in its proposal
# (openspec/changes/add-autosave-session-restore-zoom/proposal.md §Product decision), replacing choice with automatic
# persistence plus visible refusal-to-discard; upstream DB-Logseq behaves this way per source inspection of the pinned
# baseline (inspection only — no parity claim). No implementation is authorized until this change records an eligible
# PRE PASS. Model policy note: PHASE_POLICY["11"] requires implementation>=DeepSeek tier 3, test>=Qwen tier 2,
# review>=Qwen tier 2; IMPLEMENTATION_MODEL below is the operator's recorded class assignment under the single-model
# operational precedent (fix-interior-edit-linebreak, fix-rich-save-boundary-and-layout) — fresh reviewers honestly
# cannot attest the implementing session's model identity and only attest their own class at the tier-2 floor.
# On 2026-10-09, on the operator directive «применяй change» for their requirement
# «5. Формат даты в заголовке дня журнала должен быть: YYYY-MM-DD», control hands off to
# `add-journal-date-display-format` as the active corrective carrier. Operator product decision 2026-10-08/09:
# journal day titles are auto-generated from the canonical journal date, read-only at every surface, stored in
# canonical ISO `YYYY-MM-DD`, while presentation follows a persisted display-format setting whose default is
# `YYYY-MM-DD` (so today's pinned behavior stays the default). The carrier removes `display` from editor-protocol
# `journal.open` (breaking internal editor protocol, recorded in its proposal), rejects `page.rename` on journal
# day pages at the graph-worker boundary, lazily repairs legacy non-ISO day titles inside `journal.open`, exposes
# `journalDate` on snapshot page entries, and adds the settings codec v2 display preset. The operator stated the
# existing legacy localized-title pages carry no significant information and may be deleted (recorded here and to
# be mirrored in the ledger product-decision line); the contract repairs titles rather than deleting pages, so no
# destructive graph migration ships with this carrier. No implementation is authorized until this change records
# an eligible PRE PASS. Model policy note: PHASE_POLICY["04"] requires implementation>=DeepSeek tier 3,
# test>=Qwen tier 2, review>=Qwen tier 2; IMPLEMENTATION_MODEL below is the operator's recorded class assignment
# under the single-model operational precedent — fresh reviewers only honestly attest their own class at the
# tier-2 floor.
# On 2026-10-09, on the operator TODO of the same date («Нужно подсвечивать дату текущей открытой страницы
# журнала на календаре…», «Если в блоке редактирования нет символов, его нужно удалять…», «Если на странице
# журнала нет блоков, её нужно удалять…»), control hands off to `add-active-day-marking-and-empty-cleanup` as
# the active corrective carrier. Operator scoping answers recorded at planning: an empty block is removed only
# when it has no descendants (children are never promoted), and only journal day pages are auto-removed, only
# at the moment the user leaves them — closing the application performs no cleanup. The carrier adds two
# editor-protocol commands (`block.content.settle`, `page.delete`), the outliner `deletePage` structural
# operation, a worker-side fix so `:journal/date` resolution ignores soft-deleted pages, and the calendar
# active-day marking with a month cursor that follows the open day; no SQLite schema change and no destructive
# migration ships with it. The operator explicitly chose the standard carrier path (OpenSpec change plus fresh
# PRE review) over the direct-repair precedent (TESSERA-FULL-WIDTH-COLUMN-GUTTER). Model policy note:
# PHASE_POLICY["04"] requires implementation>=DeepSeek tier 3, test>=Qwen tier 2, review>=Qwen tier 2;
# IMPLEMENTATION_MODEL below is the operator's recorded class assignment under the single-model operational
# precedent — fresh reviewers honestly attest only their own class at the tier-2 floor. No implementation is
# authorized until this change records an eligible PRE PASS.
# On 2026-10-10 the operator issued a seven-item navigation TODO («Cтраница с датой 2026-10-26 должна иметь
# href="/journal/2026-10-26"», «Breadcrumb "Мои заметки / ..." замени на "Журнал / ..."», «По клику на первую
# секцию "Журнал" переход на href="/journal"», «На странице "/journal" должна быть лента всех непустых страниц с
# блоками, на них размещенными, по убыванию дат», «Дерево страниц /journal/* - виртуальное дерево, которое
# формируется по привязке блоков (или групп блоков, если блоки вложенные) к страницам дат», «Кроме виртуального
# журнала, должно быть реальное дерево страниц по ссылке "/pages" … Пространство имет "реальных" страниц не должно
# никак пересекаться с виртуальными страницами дней в журнале», «Кнопку "Local" убери»). Items 2 and 7 were
# delivered by an operator-ordered direct edit (4920ee7) under the hybrid process the operator chose for this
# batch; items 1, 3, 4, 5 and 6 are carried by `add-journal-and-pages-navigation`. Operator scoping answers
# recorded at planning: routing uses real paths through history.pushState with a closed shell allowlist rather
# than hash routes, chosen for universality as the surface grows toward Web while keeping reuse maximal behind
# one route grammar; the ordinary-page and journal-day namespaces are separated by the presence of `:journal/date`
# inside one UUID entity space, with no schema migration and no distinct entity kind; the `/journal` feed carries
# non-empty journal days only, newest first. Links to ordinary pages from the journal — both page-level and
# block-level — are recorded as a plan and are explicitly out of scope; no page→page edge is designed here. The
# carrier adds a DOM-free route grammar in packages/domain, replaces hash addressing in apps/web, and widens
# desktop asset serving and renderer trust to exactly that closed route set — a correctness requirement, not a
# convenience: the close handshake and the Markdown export trust both consult trustedRenderer
# (packages/desktop-cli-runtime/src/desktop-policy.ts:5, consumed at apps/desktop/src/main.ts:41, :115 and :119), so a
# renderer reloaded at /journal/<date> would otherwise be unable to close or export. No SQLite schema change, no
# editor-protocol command change and no destructive migration ships with it. Model policy note:
# PHASE_POLICY["04"] requires implementation>=DeepSeek tier 3, test>=Qwen tier 2, review>=Qwen tier 2;
# IMPLEMENTATION_MODEL below is the operator's recorded class assignment under the single-model operational
# precedent — fresh reviewers honestly attest only their own class at the tier-2 floor. No implementation is
# authorized until this change records an eligible PRE PASS. The paragraph above is that carrier's own record; it was
# archived on 2026-10-10 as 2026-10-10-add-journal-and-pages-navigation and the fields below it were re-recorded for
# the carrier that is active now.
# Historical control: ACTIVE_CHANGE: add-sberos-portable-desktop
# On 2026-10-10 the operator asked for the analogous deployment route on a SberOS Linux x86_64 laptop whose account
# has no admin rights («Сделай аналогичный вариант деплоя на SberOS»), directly after the Windows portable route
# shipped (docs/DEPLOY-PORTABLE.md, deploy/Tessera.cmd, commit 3afddf5). This one cannot be a direct edit: the frozen
# contract qualifies one platform only — openspec/specs/desktop-cli-runtime/spec.md:80 reads "The Windows desktop
# distribution" — so adding a target changes a requirement, not a build flag. Operator scoping answers recorded at
# planning: x86_64 target; an ordinary shell exists on that laptop, so the launch can be executed and booked instead
# of argued; the Electron portable folder was chosen over a Node-in-$HOME-plus-browser host, which would need a new
# `/local/editor` server entry point. Explicitly not chosen: `--no-sandbox`. Without elevated rights neither a
# root-owned setuid `chrome-sandbox` nor a kernel policy change can be installed there, so where unprivileged user
# namespaces are unavailable the client must refuse to start with an explanation (design D4 branch C) rather than run
# unprotected, and `deploy/probe-sberos-linux.sh` is the instrument that says which branch the laptop is in before
# anything calls the target qualified. Model policy note: PHASE_POLICY["11"] requires implementation>=DeepSeek tier 3,
# test>=Qwen tier 2, review>=Qwen tier 2 — satisfied by the recorded assignments below; no implementation is
# authorized until this change records an eligible PRE PASS.
# ACTIVE_PHASE "04" named the primary contract surface of the now-archived add-journal-and-pages-navigation carrier
# (tasks-journals routing, plus the editor-ui and desktop-cli-runtime deltas it synced); that text is kept as history.
# ACTIVE_PHASE is now "11" because this carrier modifies the desktop-cli-runtime capability only — packaging target,
# portable state relocation and the sandbox posture — and touches no tasks-journals, editor-ui, graph-worker,
# outliner, graph-client or SQLite surface. Packaging remains dev-only tooling and `deploy/*` stays an inert asset
# folder, so the dependency direction and the single-writer authority rule are unchanged by construction.
# This does NOT reopen any archived carrier or the roadmap: NEXT_PHASE_ALLOWED stays false.
# Historical control: ACTIVE_PHASE: 11
# PHASE_STATUS: IMPLEMENTATION — add-autosave-session-restore-zoom planning set committed (09332e5 plus the
# PRE-mustFix amendment 1e62ace; proposal, design D1–D5, tasks, spec deltas desktop-cli-runtime 1 MODIFIED +
# 2 ADDED and editor-ui 1 MODIFIED + 1 ADDED; openspec validate --all --strict 23/0; status 4/4). Fresh
# read-only PRE attempt #2 issued PRE PASS with empty mustFix (attempt #1 PRE FAIL — two mustFix closed by
# 1e62ace); the report is booked at
# openspec/changes/add-autosave-session-restore-zoom/evidence/pre-implementation-gate.json and `pnpm phase:pre`
# returned GATE_STATUS: PASS at PHASE_STATUS=PLANNING (exit 0, GATE_STATUS: PASS; audit also PASS), which
# authorizes production edits strictly inside the scope sections below. Fail-closed
# proof retained: before booking, --pre failed with exactly the "missing pre review report" finding. Per the
# standing rule, after each later status flip only the CURRENT_PHASE.md
# and tasks.md SHA-256 entries inside the existing gate reports are refreshed — never a conclusion, precondition,
# gateStatus or another report's fingerprint.
# PHASE_STATUS: VERIFICATION — add-autosave-session-restore-zoom tasks §1–§4 and 5.1–5.3 evidenced in
# openspec/changes/add-autosave-session-restore-zoom/evidence/implementation-run-2026-10-08.md: red baseline
# 069ff4f; production 72ab26e; §3 defect fixes ca545b2 (draft-boundary heading vocabulary) and a617fcf
# (never-loaded window teardown); ledger line e55efca. Full suites on the final tree: pnpm test 347 passed /
# 1 failed (only UPSTREAM_PARSER_ORACLE_MISSING); pnpm test:e2e ×2 exit 0 (sole flaky pre-existing journal,
# auto-retried green); BDD 113 scenarios / 404 steps; build+package+test:desktop 16 passed; parity 35 passed /
# 1 failed with the same permitted oracle; openspec validate --all --strict 23/0; openspec status 4/4;
# typecheck and boundaries clean. Two environment incidents closed without weakening any check: untracked
# scope findings (operator-ordered resume.txt removal plus own tmp transcripts) and %TEMP% fixture-junk
# degradation of the phase-gate unit fixtures (operator-approved cleanup of tessera-* dirs older than 1h,
# 1630 removed / 0 failed, fixture file re-measured 16 passed). Per the standing rule only the
# CURRENT_PHASE.md and tasks.md SHA-256 entries inside the existing gate reports are refreshed.
# PHASE_STATUS: HANDOFF_REQUIRED — `add-autosave-session-restore-zoom` was archived on 2026-10-08 after a
# green machine phase:post (GATE_STATUS: PASS, re-confirmed on the final tree) and a fresh read-only POST PASS
# (empty mustFix, honest tier-2 self-attestation, archiveAllowed: true); see
# openspec/changes/archive/2026-10-08-add-autosave-session-restore-zoom/evidence/post-implementation-gate.json.
# The desktop-cli-runtime spec absorbed +2 added / ~1 modified and editor-ui +1 added / ~1 modified — all five
# requirement blocks verified byte-verbatim against the deltas before commit; final openspec validate --all
# --strict 22 passed / 0 failed. The carrier closed TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM in the ledger
# (red baseline 069ff4f, production 72ab26e, §3 fixes ca545b2/a617fcf) and produced no parity evidence: the
# L5 matrix row stays compatible:false / evidence:test-double untouched. ACTIVE_CHANGE still names the archived
# change, so the end-of-roadmap terminal FAIL state resumes (check:phase-gate reports the active change as no
# longer living under openspec/changes/) — the expected terminal state per the established rule, unrepaired.
# The archived gate reports keep their pre-archive artifact paths per the fix-rich carrier precedent.
# PHASE_STATUS: PLANNING — add-journal-date-display-format planning set committed (50e729d: proposal, design
# D1–D6, tasks 21, spec deltas tasks-journals RENAMED+MODIFIED + 1 ADDED and editor-ui 1 MODIFIED; openspec
# validate --all --strict 23/0; openspec status 4/4). No production edit is authorized until a fresh read-only
# PRE PASS is booked under this change and `pnpm phase:pre` returns GATE_STATUS: PASS at PHASE_STATUS=PLANNING.
# PHASE_STATUS: IMPLEMENTATION — fresh read-only PRE issued PRE PASS with empty mustFix (8 nonCritical findings
# carried into implementation/evidence); the report is booked at
# openspec/changes/add-journal-date-display-format/evidence/pre-implementation-gate.json and `pnpm phase:pre`
# returned GATE_STATUS: PASS at PHASE_STATUS=PLANNING (exit 0), which authorizes production edits strictly
# inside the scope sections below. Fail-closed proof retained: before booking, --pre failed with exactly the
# "missing pre review report" finding. Per the standing rule, after each later status flip only the
# CURRENT_PHASE.md and tasks.md SHA-256 entries inside the existing gate reports are refreshed — never a
# conclusion, precondition, gateStatus or another report's fingerprint.
# PHASE_STATUS: VERIFICATION — add-journal-date-display-format tasks §1–§4 and 5.1–5.3 evidenced in
# openspec/changes/add-journal-date-display-format/evidence/implementation-run-2026-10-09.md: red baseline
# 1100cb1, production 8c0e071, full-suite evidence b980547, ledger/matrix registration d2e50af. Re-measured
# 2026-10-09: pnpm test 363 passed / 1 failed (sole failure the unchanged UPSTREAM_PARSER_ORACLE_MISSING);
# pnpm test:parity 35 passed / 1 failed (same single permitted red); pnpm test:e2e 33 passed / 1 pre-existing
# fixme skip; pnpm test:bdd 115 scenarios / 420 steps; pnpm test:property 32; packaged desktop 16 passed;
# typecheck clean; check:specs OK (21 capabilities); check:boundaries OK; openspec validate --all --strict
# 23/0; openspec status 4/4. POST review and pnpm phase:post must pass before archive.
# PHASE_STATUS: HANDOFF_REQUIRED — `add-journal-date-display-format` was archived on 2026-10-09 after a
# green machine phase:post (GATE_STATUS: PASS booked fresh: fail-closed --post proof 'missing post review
# report' taken BEFORE booking, then PASS after) and a fresh read-only POST PASS (empty mustFix, honest
# tier-2 self-attestation, archiveAllowed: true; all ten reviewedArtifacts hashes independently recomputed
# and matched byte-for-byte by both the reviewer and the implementing session); see
# openspec/changes/archive/2026-10-09-add-journal-date-display-format/evidence/post-implementation-gate.json.
# The tasks-journals spec absorbed +1 added / ~1 modified / →1 renamed and editor-ui ~1 modified — every
# requirement block verified byte-verbatim against the deltas before commit (old FROM header absent, TO
# header present exactly once); final openspec validate --all --strict 22 passed / 0 failed (length INFOs
# informational only). Fresh re-measurements at HEAD 14d14db: pnpm test:parity 35/1-oracle, pnpm verify
# chain clean to the unit stage where the ONLY failure is the permitted parser oracle (363 passed / 1);
# one load-induced phase-quality-gate unit flake under parallel load was root-caused and registered in the
# evidence (§5) with isolated 16/16 and full-run green controls. The carrier closed TESSERA-JOURNAL-ISO-TITLE
# in the ledger and gained only the named L3j carve-out row in the matrix; no new parity evidence was created.
# Operator decision 2026-10-09 for the live graph: the six empty legacy-title day pages are NOT deleted —
# they will be normalized by the shipped lazy repair when opened (no raw-graph-write route was used or needed).
# ACTIVE_CHANGE still names the archived change, so the end-of-roadmap terminal FAIL state resumes
# (check:phase-gate reports the active change as no longer living under openspec/changes/) — the expected
# terminal state per the established rule, unrepaired. The archived gate reports keep their pre-archive
# artifact paths per the fix-rich carrier precedent.
# PHASE_STATUS: PLANNING — add-active-day-marking-and-empty-cleanup planning set committed (f526e5f: proposal,
# design D1–D9, tasks 0–5, spec deltas tasks-journals 2 ADDED + editor-ui 1 ADDED + outliner 1 ADDED;
# openspec validate --all --strict 23 passed / 0 failed; openspec status 4/4). Planning measurements on HEAD
# 9e49a1b before any edit: `openspec validate --all --strict` 22/0, `check:phase-gate` FAIL with the terminal
# end-of-roadmap finding, BDD `--tags=@journal` 4 scenarios / 30 steps passed, full BDD 115 scenarios /
# 420 steps passed.
# No production edit is authorized until a fresh read-only PRE PASS is booked under this change and
# `pnpm phase:pre` returns GATE_STATUS: PASS at PHASE_STATUS=PLANNING.
# PRE lifecycle for this carrier (all three attempts booked, no report edited after booking):
# attempt #1 PRE FAIL (4 mustFix: settle/flush order, pages[0]-fallback cleanup candidate, non-existent
# @editor/@outliner BDD selectors producing a falsely-green 0-scenario run, self-contradicting ADDED scenarios
# in the tasks-journals delta) — evidence/pre-implementation-gate-attempt1-fail.md, repaired in 7f8635e;
# attempt #2 PRE FAIL (1 mustFix: settling an editing pass must not depend on a draft still queued in `pending`,
# because the 700 ms autosave drains it — plus a deterministic autosave-timing pin) —
# evidence/pre-implementation-gate-attempt2-fail.md, repaired in 82f3128;
# attempt #3 PRE PASS at HEAD 82f3128 — evidence/pre-implementation-gate.json (reviewerContext
# fresh-read-only, honest Qwen-class tier-2 self-attestation, 13 fingerprinted artifacts), and
# `pnpm phase:pre` → GATE_STATUS: PASS. Production edits are now authorized strictly inside the two scope
# sections below; the eleven non-critical findings booked in the PRE report must be reflected in
# evidence/implementation-run-2026-10-09.md rather than silently fixed.
# PHASE_STATUS: VERIFICATION — add-active-day-marking-and-empty-cleanup tasks §1–§4 and 5.1–5.4 evidenced in
# openspec/changes/add-active-day-marking-and-empty-cleanup/evidence/implementation-run-2026-10-09.md: planning
# set f526e5f handed off at 6001447, PRE attempt #1 FAIL booked in 7f8635e, attempt #2 FAIL booked in 82f3128,
# attempt #3 PRE PASS booked together with the flip to IMPLEMENTATION in f8264b0; red tests and production
# landed together in d650c01 (TDD order is recorded per-layer in the evidence file, not as separate commits).
# Re-measured 2026-10-09 after the last renderer edit: pnpm test 378 passed / 1 failed (sole
# failure the unchanged UPSTREAM_PARSER_ORACLE_MISSING); pnpm test:parity 35 passed / 1 failed (same permitted
# red); pnpm test:e2e 47 passed / 1 pre-existing fixme skip; pnpm test:bdd 126 scenarios / 505 steps;
# pnpm test:property 33; packaged desktop 17 passed against the freshly built bundle; typecheck clean;
# check:specs OK (21 capabilities); check:boundaries OK; GATE_STATUS: PASS; openspec validate --all --strict
# 23/0; openspec status 4/4. POST review and pnpm phase:post must pass before archive.
# PHASE_STATUS: HANDOFF_REQUIRED — `add-active-day-marking-and-empty-cleanup` was archived on 2026-10-09 after
# a green machine phase:post (fail-closed `--post` proof taken BEFORE booking — exactly one finding,
# `missing post review report` (.tmp/post-round1fix.txt) — then `GATE_STATUS: PASS` after booking,
# .tmp/post-machine-final2.txt) and a fresh read-only POST PASS with empty mustFix (attempt №2 on HEAD 989c42c,
# honest tier-2 self-attestation, archiveAllowed: true). POST attempt №1 issued POST FAIL with two bookkeeping
# mustFix (missing standing SHA-refresh in the booked PRE report; unticked task 2.4) and is retained UNEDITED as
# openspec/changes/archive/2026-10-09-add-active-day-marking-and-empty-cleanup/evidence/post-implementation-gate-attempt1-fail.md;
# the repair commit 989c42c changed only the two permitted SHA records plus that checkbox. The implementing
# session re-measured every reviewedArtifacts hash from worktree bytes, which caught two hand-typed hashes the
# machine gate rejected — the measured values were booked instead of the expectation being weakened.
# Specs absorbed at archive: tasks-journals +2 ADDED requirements (+10 scenarios), editor-ui +1 (+8),
# outliner +1 (+4); every block verified byte-verbatim against its delta (SHA-256 match ×3; no MODIFIED or
# REMOVED delta existed), `pnpm check:specs` OK (21 capabilities), final `openspec validate --all --strict`
# 22 passed / 0 failed after the move. Final measurements: unit 378 passed / 1 failed and parity 35 passed /
# 1 failed with the ONLY failure the unchanged UPSTREAM_PARSER_ORACLE_MISSING; e2e 47 passed / 1 pre-existing
# fixme skip; BDD 126 scenarios / 505 steps; property 33; packaged desktop 17 against the freshly built bundle;
# typecheck clean. The carrier closed TESSERA-EMPTY-BLOCK-AND-DAY-CLEANUP in the ledger append-only (numstat
# 2/0) and created no new parity evidence — docs/COMPATIBILITY-MATRIX.md is untouched. Delivered operator TODO:
# the open journal day is marked on the calendar, an editing pass never leaves an emptied leaf block behind, and
# a journal day left without blocks is removed on leave (never on close — deliberate Non-Goal with a
# mutation-proven desktop pin).
# PHASE_STATUS: IMPLEMENTATION — add-journal-and-pages-navigation records a green PRE lifecycle. Attempt #1
# (fresh read-only) issued PRE FAIL with four mustFix; the repair shipped as its own commit 926edc4 (the planning set
# is never amended because BASE_COMMIT must stay resolvable) and the FAIL report is booked unedited as
# evidence/pre-implementation-gate-attempt1-fail.md. Attempt #2 (a different fresh read-only session, Qwen tier-2 floor
# self-attestation under the single-model policy) issued PRE PASS with an empty newBlockers list; all four mustFix were
# adjudicated closed with independent code reading, and its three non-blocking findings were closed before booking
# (path-only route parsing so desktop-lifecycle.test.ts:4 stays green; canonical date without a live day resolves to
# not-found with no journal.open and no transaction; the stale handoff anchor :33/:124 corrected to :41/:115/:119).
# Delta counters were re-measured after the repair: tasks-journals +4 requirements/+19 scenarios, editor-ui +2/+11,
# desktop-cli-runtime +1/+6 — total +7/+36 against the measured 22/0 baseline (`openspec validate --all --strict`
# 23 passed/0 failed, `openspec status` Progress 4/4). The fail-closed proof (exactly "missing pre review report") and
# both review reports are in the carrier's evidence; evidence/pre-implementation-gate.json carries the PASS booking
# with machine-measured SHA-256 fingerprints, and `pnpm phase:pre` returned GATE_STATUS: PASS while this record still
# read PLANNING (after the flip the same mode answers "PRE gate requires PHASE_STATUS=PLANNING" by design, and the
# booked report is re-read by --post). No implementation edit has been made yet: §1 red baseline comes first.
# PHASE_STATUS: PLANNING for add-sberos-portable-desktop (2026-10-10). Planning set complete at
# openspec/changes/add-sberos-portable-desktop/ — proposal, specs/desktop-cli-runtime delta (1 MODIFIED + 3 ADDED),
# design D1–D5, tasks §1–§7; `npx openspec validate --all --strict` → Totals: 23 passed, 0 failed (23 items);
# `npx openspec status --change add-sberos-portable-desktop` → Progress 4/4 artifacts complete. The fail-closed proof
# is taken before booking (exactly the "missing pre review report" finding); the fresh read-only PRE report is then
# booked at evidence/pre-implementation-gate.json with machine-measured SHA-256 fingerprints, and `pnpm phase:pre` is
# expected to answer GATE_STATUS: PASS while this record still reads PLANNING. Nothing of this carrier has been
# implemented yet: the only files written are planning artifacts, the read-only deploy/probe-sberos-linux.sh
# instrument and the `.gitattributes` line that keeps *.sh checked out with LF so the script stays runnable on Linux.
# PRE attempt 1 (2026-10-10, fresh read-only) returned PRE FAIL and booked nothing. Its four mustFix items were
# repaired inside this carrier's scope, three of them after re-measuring the claim on this host: `tar.exe -tvf` of a
# `.tar.gz` built here lists `-rw-rw-rw-` and `tar.exe --mode=0755` is rejected ("Archive format gzip does't have
# such option"), so design D2 no longer claims bsdtar preserves Unix modes and tasks 4.3 asserts only what a Windows
# host can prove, with the executable-bit fix moved into the documented `chmod -R go-w` + named `chmod +x` sequence
# that group 6 executes on the target; a filter matching nothing makes Cucumber print `0 scenarios` and exit `0`
# (measured with `--name` and with `--tags @no-such-tag-zz9`), so the BDD gate moved to an `@portable` tag with a
# selected-scenario-count assertion and the scenario set grew to four; the ADDED unwritable-location requirement had
# no verifying task, so tasks 3.3 pins it at desktop level through `apps/desktop/src/main.ts:146-147`. The remaining
# items removed the pre-claimed Linux qualification from the MODIFIED requirement and from tasks 4.6 (the
# qualification state now belongs to `docs/VERIFICATION-LEDGER.md`, booked by 6.5 whichever branch applies), counted
# three ADDED requirements instead of two, and moved `apps/desktop/src/main.ts` out of this carrier's scope — an edit
# there needs a design amendment and a fresh PRE. Accepted non-criticals folded in: `editor-host.ts:37` citation,
# `node scripts/package-desktop.mjs` invoked directly instead of through the chained pnpm script, the bundle-parity
# scenario bound to a per-file path/SHA-256 manifest instead of "a requested feature", and tasks §5 renamed to the
# aggregate `pnpm verify` that AGENTS.md step 8 demands. After the repair: `npx openspec validate --all --strict`
# 23 passed / 0 failed, `pnpm check:phase-gate` GATE_STATUS: PASS, `pnpm phase:pre` still exactly
# "missing pre review report". A second fresh read-only PRE pass is required before anything is booked.
# PRE attempt 2 (2026-10-10, fresh read-only) returned PRE FAIL again and booked nothing. Two mustFix items, both
# confirmed here before editing: tasks 4.3 named a package path that does not exist because `@electron/packager`
# puts `dist/desktop` into `<release>/resources/app/`, measured with `tar.exe -tvf dist\releases\Tessera-win32-x64.zip`
# → `Tessera-win32-x64/resources/app/web/index.html`, `.../resources/app/web/assets/*`, and that listing also carries
# directory members (`drwxrwxrwx resources/app/`), so member counts could never equal file counts; and tasks 5.5 said
# `pnpm build:web`, which writes `apps/web/dist` while the desktop suite launches `dist/desktop/main.mjs`
# (`tests/desktop/client.spec.ts:10`) and copies `dist/releases/Tessera-win32-x64` (`:320`) with no global setup in
# `playwright.electron.config.ts` to build either. Root cause of both, and of PRE-1's mode claim: verification
# criteria were written from remembered layout and remembered command semantics instead of from a measurement taken
# while writing them. The corrective discipline adopted for this carrier is that every path and command appearing in
# an exit criterion is executed or inspected on this host before the criterion is booked — which is how the fixes were
# produced: real package prefix in 4.3/4.4 with regular-file-only comparison, manifest equality instead of container
# byte equality in 4.2 (archives store member mtimes), `pnpm build:desktop` plus `node scripts/package-desktop.mjs`
# in 5.5 with the citing spec lines, the design D2 claim narrowed to what was measured (`.exe` members do get an exec
# bit, extension-less binaries and `*.so*` do not), launcher invocation aligned to `sh Tessera.sh`, D3 counting four
# behaviors, tasks 3.3 pinned to the alert text this host really produces (`mkdirSync` names the directory it tried
# to create, per `editor-host.ts:37`), and 6.5 given an isolation evidence anchor for branches A/B where the sandbox
# scenario premise is false. Accepted non-criticals folded: Windows ZIP baseline manifest recorded before the script
# is parameterized, and a blocked Electron download booked as an environment blocker instead of a fabricated artifact.
# After this repair: `npx openspec validate --all --strict` 23 passed / 0 failed, `pnpm check:phase-gate`
# GATE_STATUS: PASS, `pnpm phase:pre` still exactly "missing pre review report". A third fresh read-only PRE pass is
# required before anything is booked; if it fails again on a criterion rather than on substance, the criterion set is
# redesigned rather than patched a third time.
# PRE attempt 3 (2026-10-10, fresh read-only) returned PRE FAIL with a single mustFix and no substance objections: its
# per-task sweep of tasks §2–§7 found only one broken citation — tasks 3.3 pointed at `tests/desktop/client.spec.ts:204`
# for the sibling spec's unsaved-state pin, which is actually at :203 (`:204` is the `finally` clause). Corrected to
# :203 after re-reading that spec here. Both advisory items were folded: the Risks bullet in design.md still said
# `sh deploy/Tessera.sh` while D2/D4 and tasks 4.5/6.1 say `sh Tessera.sh`, and it claimed executable modes cannot
# survive this host "at all" where the measured fact is narrower (`.exe` members do get the bit; the extension-less
# binary and `*.so*` do not). The reviewer also reported a false path already shipped in `docs/DEPLOY-PORTABLE.md`
# (`resources/app/dist/desktop/web` versus the measured `resources/app/web`) that no task could legally touch under the
# recorded scopes; rather than ship two deployment documents that contradict each other, that file is added to
# PROCESS_CONTROL_SCOPE below with tasks 4.7 correcting exactly that one sentence — a recorded scope widening, not a
# silent one. The first re-check of that claim was wrong and is corrected here rather than left standing: running the
# recursive form `findstr /s /m /c:"resources/app/dist/desktop/web" docs\*.md` prints BOTH `docs\DEPLOY-PORTABLE.md`
# (the one real occurrence, at :112) and `docs\phase-control\CURRENT_PHASE.md`, because this record quotes the stale
# path itself, three times over — in the attempt-3 narrative above, in this very sentence, and in the scope
# justification below — so any pass criterion written as a recursive search over `docs` would be
# ungreenable without deleting the evidence, which is exactly how PRE attempt 4 caught it. The criterion in tasks 4.7
# is therefore scoped to the single file it corrects. Reviewer's third note (the historical 142-scenario BDD baseline
# versus its own static count) is left to task 5.4, which measures totals freshly rather than trusting any remembered
# number.
# PRE attempt 4 (2026-10-10, fresh read-only) returned PRE FAIL on exactly that ungreenable criterion above, and stated
# no substance objection: its own sweep re-verified all fourteen `file:line` citations in the artifacts as true, the
# packaged layout claims against the existing ZIP listing, the 24 desktop spec count, the delta counts (3 ADDED +
# 1 MODIFIED requirement, 9 scenarios), the frozen-block preservation, the scope union in both directions, and the
# reachability of the cross-packaging premise (its own fetch of the pinned linux Electron archive answered
# `status 200 len 122922610`). Advisory items folded in the same pass: design D3 no longer claims the shell launcher
# mirrors all four Windows behaviors (`deploy/Tessera.cmd` hands off with `start ""` and drops arguments, so argument
# pass-through via `exec` is declared as a deliberate difference); the failure-semantics paragraph cites
# `apps/desktop/src/main.ts:146-147` like the rest of the set; task 3.1 now names the stub's shape (a `#!/bin/sh`
# script, because Git-for-Windows will not exec an extension-less native binary and the harness must not become the
# failure); task 3.3 names its own RED branch as stop-plus-amendment because both possible fix sites are outside
# IMPLEMENTATION_SCOPE; task 2.1 states that the missing-runtime-directory case completes the launcher contract of D3
# rather than mapping to a delta scenario, and reuses the `Given the built Electron desktop client` step so a desktop
# scenario cannot be green off stale build output; task 5.3 turned the inherited `[vite] page reload` clause into a
# contamination rule with a mandatory clean re-run instead of an unattributable absolute. After this repair:
# `npx openspec validate --all --strict` 23 passed / 0 failed, `pnpm check:phase-gate` GATE_STATUS: PASS, and
# `pnpm phase:pre` still exactly "missing pre review report". A fifth fresh read-only PRE pass decides booking.
# PRE attempt 5 (2026-10-10, fresh read-only) issued PRE PASS with an empty mustFix list and nine advisories. Its
# sweep re-verified the whole citation set again (all `file:line` references in the four artifacts, the packaged
# layout against the existing ZIP listing and its on-disk copy, the 24 desktop spec declarations, the 21 capability
# count and both gate output strings, the checksum key for the pinned linux Electron archive inside
# `node_modules/electron/checksums.json`, the two-line `.gitattributes` addition against the probe script's actual
# bytes — `CRcount=0`, first bytes `#!/bin/sh\n`), traced every requirement and scenario to a task and back, checked
# scope in both directions including the late `docs/DEPLOY-PORTABLE.md` entry, and confirmed no text claims a Linux
# qualification or a disabled sandbox. Before booking, its first advisory was folded: tasks 4.7 said this record
# quotes the stale package path "twice" where the measured count is three, so the wording now matches the measurement.
# Eight further advisories were then applied to the artifacts before their fingerprints were taken, each one the
# reviewer's own named repair rather than an invention of this session: the unit harness normalizes MSYS-style paths
# and copies the launcher next to the stub so `dirname $0` resolves inside the temporary directory (tasks 3.1); the
# shell launcher's bytes are pinned CRLF-free where `.gitattributes` alone would be an invisible assumption (3.2);
# 5.5's build inputs stayed as the previous round required while 5.3 gained `--retries=0` so a retry cannot mask a
# flake; 5.2 now names the parity failure by its message instead of calling it a test title; 5.6 states that audit
# mode never reads review reports (`scripts/phase-quality-gate.mjs` calls `validateReview` only under `--pre`/`--post`)
# so its value is boundary and scope drift only; design D2 dropped the unmeasurable claim about `unzip` being absent
# on the target; and the proposal's migration sentence now says what `tests/desktop/cross-shell.spec.ts` really checks
# — semantic equivalence over one `node:sqlite` file, not a byte-level layout claim. One advisory is deliberately NOT
# applied now because it can only be answered by measurement during implementation: if the win32 file manifest ever
# differs between packager runs, the drift is booked as evidence in `evidence/windows-baseline-manifest.md` rather
# than resolved by loosening the manifest criterion (tasks 4.2). Booking used
# machine-recomputed SHA-256 over the reviewed bytes as they stand after this fold; the report is
# openspec/changes/add-sberos-portable-desktop/evidence/pre-implementation-gate.json, and `pnpm phase:pre` answered
# GATE_STATUS: PASS while this record still reads PLANNING, which is the only moment that mode accepts — after a later
# flip the same mode reports "PRE gate requires PHASE_STATUS=PLANNING" by design and `--post` re-reads this report.
# Advisory identity disclosure, kept out of the report body deliberately: the fresh read-only pass and this planning
# session run on the same model stack, which the operator-approved single-model policy allows at the recorded review
# floor (Qwen tier 2), with honest self-attestation and a distinct fresh context rather than a different vendor. The
# Phase 11 matrix names DeepSeek tier 3 for the implementation stage; when the first production edit is attempted, the
# gate compares the record's IMPLEMENTATION_MODEL, so the operator is asked at handoff whether this session performs
# implementation or whether the stage is handed to the prescribed class. That question is raised, not assumed away.
# PHASE_STATUS: IMPLEMENTATION — add-sberos-portable-desktop records a green PRE lifecycle. Five fresh read-only
# attempts were run and only the fifth passed: attempts #1–#4 returned PRE FAIL (four/two/one/one mustFix items) and
# booked nothing, every repair landed inside this carrier's scope, and no report was edited after booking.
# evidence/pre-review-attempts.md quotes attempts #2–#4 verbatim and records attempt #1 by its demands and the repairs
# they produced, because that first report was delivered in session and never written to a file — a gap stated there
# rather than papered over. After the last artifact fold,
# openspec/changes/add-sberos-portable-desktop/evidence/pre-implementation-gate.json was booked with reviewerVerdict
# "PRE PASS", mustFix [], nine preconditions, reviewAttempt 5 and reviewedArtifacts whose SHA-256 values were computed
# mechanically from the reviewed bytes by a node pass over the files themselves — no hand-transcribed hex anywhere.
# Measured:
# `npx openspec validate --all --strict` → Totals: 23 passed, 0 failed (23 items); `node scripts/phase-quality-gate.mjs
# --audit` → GATE_STATUS: PASS (scope and model checks); `node scripts/phase-quality-gate.mjs --pre` → GATE_STATUS:
# PASS while PHASE_STATUS still read PLANNING, which is the only state that mode accepts (scripts/phase-quality-gate.mjs:224);
# the fail-closed reading immediately before booking is retained above, exactly one finding, "missing pre review report".
# This flip necessarily invalidates this record's own entry in that map, because the record hashes itself; by the rule
# booked in the report's fingerprintProvenance, exactly that one entry (plus the same map's tasks.md entry whenever
# group 2–§5 ticks land) is re-measured and rewritten by a mechanical pass at flip time, so `--post`, which re-validates
# the PRE report at scripts/phase-quality-gate.mjs:229, stays honest about what was actually reviewed. Nothing else in
# the report may be altered post-booking, and no earlier phase's status history is rewritten — additive annotation only.
# Model-class caveat for this stage: the Phase 11 matrix names MODEL_RECOMMENDATION implementation=DeepSeek-V4-Flash-0731-262k
# for this stage; nothing in this session honestly attests to that class, so the first production edit is held until the
# operator answers the handoff question (this session continues, or the stage is handed to the prescribed class). Not an
# excuse to bypass the gate: if the audit demands escalation it must report MODEL_SWITCH_REQUIRED. The implementation
# sequence now starts at group 2 (BDD RED with the fresh scenario baseline in evidence/bdd-baseline.md), then group 3
# (unit contracts plus the desktop unwritable-location pin), then group 4 (`deploy/Tessera.sh`, packaging
# parameterization, docs/DEPLOY-SBEROS.md, the docs/DESKTOP.md pointer and the 4.7 correction); the operator-side probe
# result and the laptop qualification (group 6) stay outstanding and gate only the qualification claim.
# Handoff checkpoint answered the same day, booked in
# openspec/changes/add-sberos-portable-desktop/evidence/operator-decisions-2026-10-10.md with both selections quoted
# verbatim. On the class question the operator selected «Всё здесь, зафиксировать понижение»: production for this
# carrier is performed by this session, whose honest self-attestation is Qwen tier 2, while IMPLEMENTATION_MODEL keeps
# the Phase 11 recommendation untouched — the deviation is booked as an explicit operator decision under the recorded
# single-model precedent rather than hidden by editing a control field, and a genuinely stronger model stays preferred
# if one ever becomes available here. On evidence the operator selected «Запущу probe сейчас и пришлю отчёт», so
# groups 2–5 proceed branch-independently while tasks 1.1–1.3 wait for the laptop report; until that report is booked,
# no document may state which sandbox branch SberOS gets, and the POST review stays a separate fresh read-only pass.
# Attempt 6 re-booking (2026-10-10, design D6). The attempt-5 frozen map included three files that this carrier's own
# scope sections oblige it to edit — scripts/package-desktop.mjs (task 4.2), docs/DESKTOP.md (task 4.6),
# docs/DEPLOY-PORTABLE.md (task 4.7) — and since --post re-validates the PRE report
# (scripts/phase-quality-gate.mjs:229) with no exception for stale digests (docs/PHASE-QUALITY-GATES.md:94), the POST
# criterion was ungreenable by construction: three stale-fingerprint findings for every possible implementation. The
# measured digests, the two rejected repairs (revert the required edits; overwrite the hex in the report that grants
# permission) and the BASE_COMMIT hash proof are booked in evidence/pre-review-attempts.md under attempt 6, with the
# operator authorization quoted verbatim («Ремонт в объёме + свежий PRE (рекомендую)»). PHASE_STATUS is therefore returned
# to PLANNING for one fresh read-only pass over the corrected planning set. This is a control-record repair, not a
# restart, and the reviewer is told so: groups 2–5 are already implemented and measured on disk (deploy/Tessera.sh, the
# --platform/--arch packaging parameter, tests/unit/portable-launchers.test.ts,
# tests/bdd/steps/portable-desktop.steps.ts, the extra tests/desktop/client.spec.ts case, docs/DEPLOY-SBEROS.md), that
# work is disclosed as existing and is not what this pass approves; attempts 1–5 and their mustFix history stay untouched,
# and attempt 5's PASS remains on record as superseded rather than erased. While the status reads PLANNING, booking work
# continues (evidence files, the ledger row, tasks §2–§5 ticks) and no new production surface is opened beyond the
# carrier. After attempt 6 issues PRE PASS, the status returns to IMPLEMENTATION and only tasks.md plus this record's own
# map entries are re-measured by machine pass.
# Attempt 7 booking and the return to IMPLEMENTATION (2026-10-10, design D6, tasks 8.4/8.5). The seventh fresh
# read-only pass re-measured all five attempt-6 repairs and issued PRE PASS with an empty mustFix list and four
# advisories, every one folded into the artifacts before a single digest was captured; its verdict is booked verbatim
# in openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md under attempt 7, and the superseded
# attempt-5 PASS is retained byte-for-byte in …/evidence/pre-implementation-gate-attempt5-pass.md because the gate
# reads only the canonical report path. The corrected freeze holds eleven fingerprints instead of fourteen:
# scripts/package-desktop.mjs (task 4.2), docs/DESKTOP.md (task 4.6) and docs/DEPLOY-PORTABLE.md (task 4.7) left the
# map, and their pre-change bytes are proven by BASE_COMMIT blobs that hash exactly to the attempt-5 values —
# re-measured during the booking pass: 1628 B 39853f38…, 5956 B b535c580…, 8510 B 42bec7ba… Machine facts of that
# pass: `node scripts/phase-quality-gate.mjs --pre` printed GATE_STATUS: PASS while this record still read PLANNING;
# deliberately rewriting one of the eleven digests (.gitattributes -> sixty-four zeroes) made it print
# GATE_STATUS: FAIL with `stale fingerprint for .gitattributes` and exit 1, and restoring the bytes byte-identically
# brought PASS back, so the freeze still bites on a single altered value. Four of the eleven entries intentionally
# differ from their attempt-5 digests (design.md, tasks.md, evidence/pre-review-attempts.md and this record), which is
# exactly what design D6 consequence 1 states instead of claiming equality. This flip is the standing-rule edit it
# describes; afterwards only this record's and tasks.md's map entries were re-measured by machine pass, per the
# ordering rule in docs/PHASE-QUALITY-GATES.md:98. Nothing about the flip changes scope or claims: groups 1 and 6
# stay blocked on the operator's laptop probe report, and SberOS Linux x86_64 qualification stays unclaimed.
# Historical control: PHASE_STATUS: IMPLEMENTATION
# Closed 2026-10-10: add-journal-and-pages-navigation ran its full lifecycle under the Phase 04 policy — red
# baseline c86c5ed, production 9e6af1c053c312341d41679a0de5976f43e96236, tasks §1–§5 all evidenced in
# openspec/changes/archive/2026-10-10-add-journal-and-pages-navigation/evidence/implementation-run-2026-10-10.md
# (§1 red, §2 green, §3 regressions plus §3.5 final re-measurements, §4 process findings, §5 POST booking).
# A fresh strictly read-only review pass issued POST PASS with an empty mustFix at HEAD e316074 and the report is
# booked at …/evidence/post-implementation-gate.json with machine-measured fingerprints; `pnpm phase:post` printed
# GATE_STATUS: PASS at that commit (booked in 7b0df9e), which is what unlocked archival. The change was then
# archived by `openspec archive --yes` as 2026-10-10-add-journal-and-pages-navigation: desktop-cli-runtime +1,
# editor-ui +2, tasks-journals +4 requirements (+7 requirements / +36 scenarios total), and all seven requirement
# blocks were re-verified byte-verbatim against the deltas after the sync. ARCHIVE_ALLOWED stays false because the
# closed record carries no pending archive; NEXT_PHASE_ALLOWED stays false — no Phase 15 exists and the roadmap
# ended with the archived Phase 14.
# One process violation is retained on the record rather than rewritten: after PRE booking, a green-phase
# paragraph had been appended to the SHA-frozen design.md (commit 9e6af1c). The machine gate reported it as a
# stale fingerprint, the paragraph was removed, design.md recomputes to the booked 34d6734a36f7da…52fd, and the
# content plus the finding live in evidence §4.1/§4.2 and in the ledger row
# "Process violation self-caught by the machine gate". History was not rewritten.
# The end-of-roadmap terminal FAIL state resumes by design: ACTIVE_CHANGE names the archived change, which no
# longer lives under openspec/changes/, so the gate reports the missing active change; this is the established
# unrepaired terminal state, and its transcript is quoted below verbatim. Full suites on the final tree: e2e
# 1 pre-existing skip + 56 passed, desktop 24 passed, BDD 142 scenarios / 613 steps, unit 390 passed /
# 1 failed, parity 35 passed / 1 failed — the single red being UPSTREAM_PARSER_ORACLE_MISSING, the carried
# Phase 03 environment blocker which only the draft `restore-parser-oracle` may resolve. No parity claim was
# produced by this carrier and docs/COMPATIBILITY-MATRIX.md stayed untouched.
# Still OPEN for separate operator handoffs (deliberately NOT started here): full state restore after
# close/reboot beyond the last-opened page, journal links to real pages (both levels), and the previously
# deferred TESSERA-LOCAL-COLLAPSE / TESSERA-RICH-BLOCK-KEYBOARD findings.
# Terminal transcript, captured on this closed record: `pnpm check:phase-gate` →
# `IMPLEMENTATION_LOCKED: true`, `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k;
# test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k`,
# `FAIL active OpenSpec change does not exist: add-journal-and-pages-navigation`, `GATE_STATUS: FAIL`, exit 1 —
# and `openspec validate --all --strict` → `Totals: 22 passed, 0 failed (22 items)`. The gate failure is the
# expected end-of-roadmap condition, not a regression to repair; the spec corpus itself stays clean.
# Verification flip (2026-10-10). The sentence above ("No implementation edit has been made yet") is the state of
# this record at PRE-booking time and is kept as history. Implementation is now complete and committed: red baseline
# c86c5ed, production commit 9e6af1c053c312341d41679a0de5976f43e96236 (22 files, 968 insertions / 88 deletions),
# every path inside the union of the two scope sections below relative to BASE_COMMIT 0561abb (measured set = 32
# paths). Measured sets on the final tree: e2e 1 pre-existing skip + 56 passed; desktop 24 passed; BDD
# 142 scenarios / 613 steps; unit 1 failed | 390 passed; parity 1 failed | 35 passed; pnpm verify exits 1 on exactly
# that one UPSTREAM_PARSER_ORACLE_MISSING test — the carried Phase 03 environment blocker, red before and after this
# carrier, which restore-parser-oracle still owns. No parity claim was produced and docs/COMPATIBILITY-MATRIX.md is
# untouched. All transcripts live in
# openspec/changes/add-journal-and-pages-navigation/evidence/implementation-run-2026-10-10.md (§1 red, §2 green,
# §3 regressions and final runs, §3.5 final re-measurements).
# BASE_COMMIT is the planning-set commit of this carrier — the newest commit predating any implementation edit;
# every implementation edit stays inside the union of the two scope sections below relative to it (checked over
# commits, index, worktree and untracked files by scripts/phase-quality-gate.mjs). Re-recorded on 2026-10-10 for
# add-sberos-portable-desktop: the carrier's planning artifacts are still uncommitted by choice, so the base is HEAD
# itself — 3afddf5 (docs(deploy): add portable no-admin Windows deployment route), the commit that predates every file
# this carrier will touch. Scope is therefore measured over index, worktree and untracked files as well as commits.
# Historical control: BASE_COMMIT: 3afddf531f887c7ddf7c10cc38f1b9ad47450009
# Historical control: IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
# Historical control: TEST_FIX_MODEL: Qwen3.8-Flash-Next-262k
# REVIEW_MODEL is re-recorded at the honestly available class after the archived tier-2 policy decision; higher classes
# stay eligible (the gate compares tiers with >=) and remain required for escalation cases when actually available.
# Historical control: REVIEW_MODEL: Qwen3.8-Flash-Next-262k
# Historical control: PRE_IMPLEMENTATION_GATE: REQUIRED
# Historical control: POST_IMPLEMENTATION_GATE: REQUIRED
# No next phase exists: the roadmap ended with the archived Phase 14, and this carrier running under the phase-11
# policy reuses that capability surface without opening a Phase 15. Any follow-on work requires its own operator handoff.
# Historical control: NEXT_PHASE_ALLOWED: false
# Archive becomes eligible only after add-sberos-portable-desktop's own PRE and POST gates pass.
# Historical control: ARCHIVE_ALLOWED: false
# Historical control: MODEL_SWITCH_POLICY: single-model review policy at the honestly available class (Qwen tier 2) — see archive/2026-10-08-harden-review-tier-2-eligibility/evidence/operator-review-tier-decision-2026-10-08.md, extending operator-self-review-decision-2026-09-29.md

# Scope for `add-sberos-portable-desktop` (ACTIVE_PHASE 11), measured against BASE_COMMIT 3afddf5.
# PRODUCT-shaped and deliberately narrow per design D1–D5: the packaging tool (scripts/package-desktop.mjs — target
# parameterization plus the per-target Electron archive/cache lookup and the tar.gz Linux artifact), the inert launcher
# assets (deploy/** — Tessera.sh, probe-sberos-linux.sh), the new deployment document (docs/DEPLOY-SBEROS.md) and the
# contracts that pin launcher behavior (tests/** — tests/unit/portable-launchers.test.ts plus the BDD feature and step
# rows). Everything else is NOT in scope: no renderer, worker, domain, graph-db, editor-ui or graph-client edit; no
# change to scripts/build-desktop.mjs (it is already target-neutral, and root-cause evidence that it is not would be a
# STOP for a design amendment plus a fresh PRE, never an in-flight widening); no apps/desktop/src/main.ts edit unless a
# measured sandbox-refusal gap proves one is needed, which also requires a design amendment first; no SQLite schema,
# command surface, wire format, plugin/remote-api/sync/query surface; no `.deb`/`.rpm`/AppImage packaging, no signing,
# no updater, no CI matrix for Linux. `--no-sandbox` and any other isolation-disabling option are out of scope by
# requirement, not by convenience. The previous carrier's scope lists are not repeated here — they live in git history
# and in openspec/changes/archive/2026-10-10-add-journal-and-pages-navigation/.
# The future archive directory is listed in advance per precedent; if the archive tool stamps a different date the
# listed path is aligned by operator-approved planned repair. openspec/specs/desktop-cli-runtime/** is listed only for
# the archive-time sync (1 MODIFIED launch requirement + 3 ADDED requirements).
# docs/COMPATIBILITY-MATRIX.md stays untouched (this carrier adds no compatibility level and produces no
# upstream-execution evidence). `restore-parser-oracle` remains a non-active planning handoff carrying
# UPSTREAM_PARSER_ORACLE_MISSING; this handoff authorizes nothing for it.
# docs/DEPLOY-PORTABLE.md is listed below because this carrier measured a false path claim already shipped in that
# document: its Verification section says the packaged renderer lives at
# `dist/releases/Tessera-win32-x64/resources/app/dist/desktop/web`, while `tar.exe -tvf` on that same archive lists it
# at `Tessera-win32-x64/resources/app/web/`. Groups 4.3 and 4.4 compare against the measured prefix, so leaving the
# stale sentence in place would leave the two deployment documents contradicting each other; tasks 4.7 corrects that
# one sentence and nothing else in the file. Scope widening, recorded here rather than discovered later.
# Historical IMPLEMENTATION_SCOPE:
# Historical scope: scripts/package-desktop.mjs
# Historical scope: deploy/**
# Historical scope: docs/DEPLOY-SBEROS.md
# Historical scope: tests/**
# Historical scope: openspec/changes/add-sberos-portable-desktop/**

# Historical PROCESS_CONTROL_SCOPE:
# Historical scope: docs/phase-control/CURRENT_PHASE.md
# Historical scope: docs/VERIFICATION-LEDGER.md
# Historical scope: docs/DESKTOP.md
# Historical scope: docs/DEPLOY-PORTABLE.md
# Historical scope: .gitattributes
# Historical scope: openspec/changes/archive/2026-10-10-add-sberos-portable-desktop/**
# Historical scope: openspec/specs/desktop-cli-runtime/**

# `fix-rich-save-boundary-and-layout` was archived on 2026-10-08 after a green machine phase:post
# (GATE_STATUS: PASS) and a fresh read-only POST PASS (empty mustFix, honest tier-2 self-attestation,
# archiveAllowed: true); see
# openspec/changes/archive/2026-10-08-fix-rich-save-boundary-and-layout/evidence/post-implementation-gate.json.
# The editor-ui spec absorbed +5 added requirements and tasks-journals +1 added (all six verified
# byte-verbatim against the deltas before commit). The carrier closed TESSERA-RICH-SAVE-BOUNDARY in the
# ledger's repaired-findings record (red baseline d91accf, fix 2f82571) and produced no parity evidence:
# the L5 matrix row stays compatible:false / evidence:test-double untouched. The end-of-roadmap terminal
# FAIL state now resumes — ACTIVE_CHANGE names the archived change, which no longer lives under
# openspec/changes/ — and is unrepaired per the established terminal-state rule. `restore-parser-oracle`
# remains the only planning handoff carrying UPSTREAM_PARSER_ORACLE_MISSING. The explicitly deferred
# operator expectations stay OPEN for a future operator handoff of their own (deliberately NOT started
# here, per NEXT_PHASE_ALLOWED: false and the carrier's Explicitly-out-of-scope record): immediate save
# without confirmation and full state restore after close/reboot, Ctrl+wheel zoom and the settings layer
# (all needing a desktop-cli-runtime delta), plus rich-fidelity rendering, tables and link-as-entity work.
# The save/cancel/discard close dialog remains required by openspec/specs/desktop-cli-runtime/spec.md.
# On 2026-10-11 the operator reported the editor-menu defect in live UI («МР остается висеть» after
# focus leaves the block; re-entry must start with the menu closed) and, on the machine-gate drift
# finding (check:phase-gate flagged ~90 files because the record still named add-sberos-portable-desktop
# while every add-editor-menu commit postdated its BASE_COMMIT), chose the standard path: control hands
# off to `add-editor-menu` as the active corrective carrier over Phase 07 (React editor/UI). The change
# had already run red-first (tasks §1: 6 failed / 1 vacuous-green) and delivered M1–M7 on this branch
# (fa49551/7d2e25a); the operator's defect became delta spec requirement «The menu lives only inside the
# editing pass» + tasks §4, red run 2 failed / 8 passed captured before the repair edit. Because
# implementation predated this record, BASE_COMMIT is the planning-set commit cd23c6f — the newest commit
# predating the first production edit (fa49551) — and scope is measured over commits, index, worktree and
# untracked files against exactly the paths this branch touched since it. Model note: PHASE_POLICY["07"]
# requires implementation>=Qwen tier 2, test/fix>=DeepSeek tier 3, review>=Qwen tier 2; IMPLEMENTATION_MODEL
# and TEST_FIX_MODEL below are the operator's recorded class assignments under the single-model operational
# precedent (fix-interior-edit-linebreak, add-autosave-session-restore-zoom) — fresh reviewers honestly
# attest only their own class at the tier-2 floor. add-sberos-portable-desktop keeps its two blocked
# operator-probe groups open; nothing about its record above is rewritten, superseded only as the ACTIVE_CHANGE
# pointer. No implementation beyond the recorded scope is authorized until this carrier records an eligible
# PRE PASS.
# Historical control: ACTIVE_CHANGE: add-block-structure-keys
# Historical control: ACTIVE_PHASE: 07
# Second iteration flip (2026-10-11, operator directive): «МР — как элемент блока» — move the menu
# inside the block, never cover its contour, match the top radii, propose further integration.
# This is a new product delta over the same carrier (delta-spec requirement + design M10 +
# tasks §5 booked BEFORE any production edit), so PHASE_STATUS returned from VERIFICATION to
# IMPLEMENTATION; the §4 POST PASS stays booked as history of that byte state and both gate
# reports will be re-booked with fresh read-only reviews once §5 reaches its final bytes.
# Verification flip 2 (2026-10-11): §5 reached its byte state under test — red baseline 3 failed /
# 10 passed, green 13/13 focused, 13/13 standing suites, full fresh-server e2e 114 passed /
# 1 skipped; PHASE_STATUS returned to VERIFICATION. The first fresh read-only POST review of
# these bytes honestly FAILED on two procedural must-fixes: the new §5 delta requirement carried
# no SHALL/MUST so `pnpm exec openspec validate --all --strict` measured 23 passed / 1 failed,
# and this paragraph plus tasks §5.5 had claimed «strict OpenSpec validation green» for bytes
# where that command was still red. Repaired inside the permitted boundaries per the task 4.6
# word-level precedent (SHALL woven into the requirement text, zero semantic change; the false
# claims rewritten) and re-measured: 24 passed / 0 failed. A confirming fresh read-only POST
# round 2 over the repaired bytes and the machine-hashed re-booking of both gate reports follow
# (booked at VERIFICATION, commit 1ee9f68).
# Third iteration flip (2026-10-11, operator directive): «МР — как элемент блока» refined into
# five numeric edits — panel top offset from the block's top = corner radius + one contour
# width, panel width = block width minus twice the contour width, horizontal centering, all
# four panel corners square, and the first text line shifted down by that same offset on top of
# the standing push-down contract; the rest of the panel behavior unchanged. Reference frame
# settled with the operator at planning («впритык к контуру»): the block's width counts the
# visible contour, so the panel fits the interior between the contour lines with its top edge
# exactly below the corner-curvature zone. This is a new product delta over the same carrier
# (amended delta-spec requirements + design M11 + tasks §6 booked BEFORE any production edit),
# so PHASE_STATUS returns from VERIFICATION to IMPLEMENTATION; the §5 POST PASS (rounds 1–2)
# stays booked as history of that byte state and both gate reports will be re-booked with fresh
# read-only reviews once §6 reaches its final bytes. Same in-scope paths as §5.
# §6 verification flip (2026-10-11): §6 reached its byte state under test — red baseline
# 2 failed / 11 passed (geometry inset measured 0 against required 5; menu radii 5 against
# required 0; the M5 sum pin stayed green pre-fix by its dynamic-inset design), green 13/13
# focused (after a test-harness-only rectOf fix), 13/13 standing suites, typecheck and
# build:web exit 0, full fresh-server e2e 114 passed / 1 skipped, strict OpenSpec validation
# 24 passed / 0 failed. PHASE_STATUS returns to VERIFICATION for a fresh read-only POST review
# and the machine-hashed re-booking of both gate reports over these bytes.
# Fourth iteration flip (2026-10-11, operator defect report): with the menu shown the block's
# contour stays visible only down to the panel's bottom edge and disappears below it. Root cause
# verified on the committed bytes BEFORE any edit: since the second iteration (commit 1ee9f68,
# carried through M11 verbatim — no transparent rule ever shipped on this branch) the surface's
# own editing outline had been silenced by RECOLORING it to the page background
# (.rich-block-wrap--menu .rich-block:focus
# {outline-color:#fafbf8}) while keeping its 1px width — and the surface spans the wrap's full
# interior (no padding), so on every coincident edge (both sides beneath the menu row, the whole
# bottom) that near-white stripe paints over the wrap's sage contour: a descendant's outline
# paints above its ancestor's at identical geometry. The contour survived only where the surface
# box doesn't reach — the top band ending at the panel's bottom edge. The §6 integral-element pin
# cased the violation: it asserted surfaceOutlineColor === BACKGROUND instead of the delta-spec
# scenario's «no longer paints its own contour». This is a defect repair over the same carrier:
# the delta-spec integral scenario is clarified (the surface paints NO outline of its own —
# outline-style none, not one merely repainted), design M12 + tasks §7 are booked BEFORE any
# production edit, so PHASE_STATUS returns from VERIFICATION to IMPLEMENTATION; the §6 POST PASS
# stays booked as history of that byte state and both gate reports will be re-booked with a
# fresh read-only review once §7 reaches its final bytes. Same in-scope paths as §5/§6.
# §7 verification flip (2026-10-11): §7 reached its byte state under test — red baseline
# 1 failed / 12 passed (the strengthened integral pin measured surfaceOutlineStyle «solid»
# against required «none»: the surviving 1px background-colored stripe that painted over the
# wrap's sage contour on the coincident edges), green 13/13 focused, 13/13 standing toolbar
# suites, typecheck and build:web exit 0, full fresh-server e2e 114 passed / 1 skipped,
# strict OpenSpec validation 24 passed / 0 failed. PHASE_STATUS returns to VERIFICATION for a
# fresh read-only POST review and the machine-hashed re-booking of both gate reports over
# these bytes.
# POST round 1 (2026-10-11, fresh read-only): VERDICT FAIL on a single truthfulness mustFix —
# the root-cause histories in design M12 and in the flip paragraph above attributed the opaque
# background-recolor to M11 and claimed an iteration-2 transparent silencing that no committed
# byte ever contained (the rule ships in 1ee9f68, the second iteration; the pixel loss was
# latent since then). The mechanism, the fix, the strengthened pin and every machine measurement
# were confirmed correct firsthand. Repaired inside the permitted boundaries — design M12's
# history paragraph rewritten to the git-verified chronology, this flip paragraph's sentence
# corrected, M10's parenthetical marked as misdescribing its own bytes; production CSS and the
# test untouched. A confirming fresh read-only POST round 2 over the repaired bytes follows.
# Fifth iteration flip (2026-10-11, operator directive «Зафиксируй следующие правила
# проектирования»): the focus contract for the application and for МР — (1) navigating between
# the app's own elements moves the focus styles off the previous element onto the new one; (2)
# switching to another application must not change the in-app focus, the element states or the
# focus styles — the МР state and the edited block's focus styles stay untouched; (3) returning
# to the application restores focus to the last logical element while it is still available and
# focus was not taken by another control; and for МР specifically: the switch leaves МР and the
# block's focus styles unchanged, the return into the focused block keeps it active while
# navigation to another element moves focus there as usual, and toggling the Electron developer
# tools is equivalent to switching to another application. This directive OVERTURNS the carried
# iteration-1 advisory semantics («Alt+Tab/window deactivation ends the pass — admissible but
# un-pinned»): the operator pins the opposite. The superseded bytes (HEAD e81e66a) ended the
# pass on ANY blur whose relatedTarget was outside the wrap, and a null relatedTarget (window
# deactivation) fell through to the pass end (apps/web/src/main.tsx endPassOnOutsideBlur) — a
# booked red-first delta. New product delta over the same carrier (delta-spec requirement +
# design M13 +
# proposal bullet + tasks §8 booked BEFORE any production edit), so PHASE_STATUS returns from
# VERIFICATION to IMPLEMENTATION; the §7 POST PASS (rounds 1–2) stays booked as history of that
# byte state and both gate reports will be re-booked with fresh read-only reviews once §8
# reaches its final bytes. Production edits return to apps/web/src/main.tsx (already in scope).
# §8 verification flip (2026-10-11): §8 reached its byte state under test — red baseline
# 2 failed / 13 passed (both new focus pins red on the exact directive mechanism: the
# null-relatedTarget blur of a window deactivation ended the pass and closed МР, and the
# window-focus restore did not exist yet), green 15/15 focused (two new pins included),
# 13/13 standing toolbar suites, typecheck and build:web exit 0, full fresh-server e2e
# 116 passed / 1 skipped, strict OpenSpec validation 24 passed / 0 failed. PHASE_STATUS
# returns to VERIFICATION for a fresh read-only POST review and the machine-hashed
# re-booking of both gate reports over these bytes.
# Sixth iteration flip (2026-10-11, operator defect report + directive reminder): with МР shown
# the switch contract holds, but with the menu hidden switching to another application strips
# the focused block's contour and background — and the directive was written about ALL focused
# elements, not only blocks with the menu. Root cause verified on the committed bytes BEFORE any
# edit: the МР wrap paints contour and background unconditionally (.rich-block-wrap--menu),
# while without the menu both colors ride solely on live :focus matching (.rich-block:focus), so
# a real deactivation stops that matching — the sage outline falls back to the near-white view
# stripe and the light-sage background disappears; the §8 pins could not see it by either
# shape — the first dispatched a synthetic focusout that never withdraws :focus, the second
# blurred for real but ran with the menu shown where the wrap paints unconditionally — while
# the operator's live observation is authoritative per standing practice. This is a product
# delta over the same
# carrier (extended focus requirement + design M14 + proposal bullet + tasks §9 booked BEFORE
# any production edit), so PHASE_STATUS returns from VERIFICATION to IMPLEMENTATION; the §8
# POST PASS stays booked as history of that byte state and both gate reports will be re-booked
# with a fresh read-only review once §9 reaches its final bytes. Same in-scope paths as
# §5–§8: apps/web/src/main.tsx, apps/web/src/style.css, tests/e2e/editor-menu.spec.ts,
# openspec/changes/add-editor-menu/**.
# §9 verification flip (2026-10-11): §9 reached its byte state under test — red baseline
# 2 failed / 15 passed (both new held-focus pins red on the exact operator defect: the real
# .blur() withdrew live :focus, the menu-less surface's outline fell back to the near-white
# view stripe rgb(250, 251, 248) and the light-sage background dropped, while the search field
# lost its focus ring and nothing restored it), green 17/17 focused, 13/13 standing toolbar
# suites, typecheck and build:web exit 0 (new JS and CSS hashes — the M14 controller and mirror
# rules entered the bundle), full fresh-server e2e 118 passed / 1 skipped, strict OpenSpec
# validation 24 passed / 0 failed. PHASE_STATUS returns to VERIFICATION for a fresh read-only
# POST review and the machine-hashed re-booking of both gate reports over these bytes.
# «add-editor-menu» was archived on 2026-10-11 by explicit operator instruction after the
# operator's hands-on verification of the live Alt+Tab / DevTools focus behavior confirmed the
# §8+§9 contract: the branch reached 933c46d with a green machine phase:post (GATE_STATUS: PASS,
# archiveAllowed: true) over the machine-hashed re-booked reports; see
# openspec/changes/archive/2026-10-11-add-editor-menu/evidence/post-implementation-gate.json.
# The editor-ui main spec absorbed the delta's seven ADDED requirements (the menu contour, the
# hidden-by-default layout-independent МР toggle, the sticky top geometry, the caret-never-under
# guard, the pass-lifetime contract, the application-switch focus contract with the §9
# held-focus generalization, and the integral-element M10–M12 contract; specsUpdated: 7 added),
# strict validation re-measured 24 passed / 0 failed after the sync. Control returns to
# HANDOFF_REQUIRED with ACTIVE_CHANGE still naming the archived change; in this terminal state
# `check:phase-gate` reports FAIL only because the archived change no longer lives under
# openspec/changes/ — an expected state, not a regression. No next phase is opened
# automatically: a new carrier requires a separate operator-directed handoff checkpoint.
# On 2026-10-11 the operator issued the five-item structural keyboard directive for the block
# editing pass («Находясь в блоке редактирования: 1. Ctrl+Shift+Вниз - Создает блок ниже
# текущего. Если текущий блок имеет вложенные, то новый создаваемый блок становится первым
# вложенным. 2. Ctrl+Shift+Вверх - Создает блок выше текущего. В обоих случаях фокус переходит
# на новый блок. 3. Если в текущем блоке (на котором активный фокус) нет содержания, нажатие
# Esc снимает фокус и удаляет блок. 4. Ctrl+Tab - Делает текущий блок вложенным. 5.
# Ctrl+Shift+Tab - Поднимает блок вверх по иерархии вложенности на один уровень.») and chose the
# standard carrier path; branch add-block-structure-keys is cut from main at c45daa4. Control
# hands off to `add-block-structure-keys` as the active carrier for Phase 07. Scoping recorded at
# planning: all five operations go through semantic commands — no renderer graph writes; the
# editor protocol gains ONLY the optional `block.insert` anchor
# {block, placement: before|after|first-child} (internal additive extension by the journal.open
# precedent; old payloads validate unchanged); outliner primitives, the outliner spec and SQLite
# are untouched; Esc deletes through the existing `block.content.settle` empty-leaf semantics
# (one undo restores), an emptied parent with children survives; Esc with the shown menu closes
# only the menu (standing pin) and Esc on a non-empty block changes nothing structurally;
# shortcuts are recognized by physical key codes like the pinned Ctrl+Shift+P; in web tabs the
# browser consumes Ctrl+Tab before the page, so that pair is verified in Electron and via
# Playwright synthetic input while the other four work everywhere. Planning artifacts (proposal,
# editor-ui delta with three ADDED requirements, design D1–D4, red-first tasks) are complete and
# validated before any production edit. Model policy note: the Phase 07 row requires
# implementation>=Qwen tier 2, test>=DeepSeek tier 3, review>=Qwen tier 2; IMPLEMENTATION_MODEL
# below is the operator's recorded class assignment under the single-model operational precedent
# — fresh reviewers honestly attest only their own class at the tier-2 floor. No implementation
# is authorized until this change records an eligible PRE PASS.
# Verification flip (2026-10-11): the carrier reached its recorded final byte state under test —
# red baselines first (unit contract 1 failed / 18 passed on Unrecognized key: "anchor"; e2e suite
# 9 failed / 4 passed, each new mechanism red at its directive assertion, four standing pins green),
# then after the protocol→worker→renderer implementation the focused suite measured 13 passed /
# 0 failed (27.3s; the first fully-implemented run's 6 failures were TEST-side read races against
# the app's async command queue, fixed by expect.poll structural polling in tests 1–5, 10 and 11
# with production bytes untouched), standing adjacent suites 27 passed / 1 skipped (59.0s),
# pnpm verify green on every component attributable to this carrier (boundaries OK, specs OK,
# audit GATE_STATUS PASS without scope drift or MODEL_SWITCH_REQUIRED, typecheck 0; full vitest
# 420 passed / 1 failed — exactly the carried Phase 03 environment blocker
# UPSTREAM_PARSER_ORACLE_MISSING, including phase-quality-gate.test.ts 16/16 standalone in that
# run), build:web exit 0 (new JS hash index-DrcNfIOA.js — the structural-key edits entered the
# bundle; the CSS hash is unchanged because this carrier touches no style), full fresh-server e2e
# 131 passed / 1 skipped (6.9m) with the pre-existing backlink-panel pin as the only skip, strict
# OpenSpec validation 24 passed / 0 failed. PHASE_STATUS returns to VERIFICATION for a fresh
# read-only POST review and the machine-hashed re-booking of both gate reports over these bytes.
# Second iteration flip (2026-10-11, operator directive): «При активном фокусе на блоке клик вне
# пределов блока (в пределах приложения) должен снимать фокус с блока и переводить его в режим
# чтения.» Root cause verified on the committed bytes BEFORE any edit: a click on a non-focusable
# place inside the app (empty page space, pane padding) withdraws focus from the TipTap surface as
# a targetless focusout (relatedTarget null) — the same event class as the window deactivation that
# M13 deliberately exempts — so endPassOnOutsideBlur skips it, the pass survives without a caret
# and the held-focus mirror keeps painting focus styles on an unfocused surface. Discriminating
# the two cases by window-event order is unreliable across real Alt+Tab and the §9 synthetic
# harness, so the directive attaches to the primary cause instead: a capture-phase pointerdown on
# document during an open pass whose target lies outside the edited block's wrap ends the pass
# through the ordinary commit-loss path (endEditing + endFocus) BEFORE the browser moves focus;
# the menu row and its buttons stay inside the wrap and keep the pass (standing pins). This is a
# product delta over the same carrier (delta-spec requirement + design D5 + tasks §7 booked
# BEFORE any production edit), so PHASE_STATUS returns from VERIFICATION to IMPLEMENTATION; the
# §1–§6 POST PASS stays booked as history of that byte state and both gate reports will be
# re-booked with a fresh read-only review once §7 reaches its final bytes. Scope amendment
# recorded with this flip: tests/e2e/editor-menu.spec.ts joins IMPLEMENTATION_SCOPE because the
# pass-lifetime pins live there; it had stood unmodified since the add-editor-menu archive.
# §7 verification flip (2026-10-11): §7 reached its byte state under test — red baseline
# 3 failed / 17 passed in tests/e2e/editor-menu.spec.ts (each new pin red on its directive
# assertion: the pass survives a click on empty page space, the shown menu survives it, the
# uncommitted draft is lost), green 20/20 focused after the App-level capture-pointerdown exit,
# trio 10 passed / 1 skipped, typecheck and build:web exit 0 (new JS hash index-DdtkzTRY.js, CSS
# unchanged), pnpm verify green on every component attributable to this carrier (audit PASS,
# vitest 420 passed / 1 failed — exactly the carried UPSTREAM_PARSER_ORACLE_MISSING,
# phase-quality-gate.test.ts 16/16 standalone), full fresh-server e2e 134 passed / 1 skipped
# (7.0m) with the pre-existing backlink-panel pin as the only skip, strict OpenSpec validation
# 24 passed / 0 failed recomputed at booking. PHASE_STATUS returns to VERIFICATION for a fresh
# read-only POST review and the machine-hashed re-booking of both gate reports over these bytes.
# Third iteration flip (2026-10-11, operator defect report): «Перехожу на блок, у которого есть
# вложенные блоки. Открываю в нем панель МР. Затем перехожу на первый снизу вложенный блок (клик
# мышкой). Вложенный блок слетает со своего места и встает под первой строкой первого блока,
# закрывая его содержание. Проверь возможные накладки блоков друг на друга. Блоки могут быть
# разной вложенности. Открытие панели МР, а также другие действия, могут приводить к изменениям
# высоты, вертикальным перемещениям. Блоки должны четко отслеживать свои границы, позиции, не
# сбиваться, не налезать на другие вне зависимости от уровня вложенности.» Root cause verified on
# the committed bytes BEFORE any edit by an e2e forensics probe (temporary, deleted after
# diagnosis): after switching from a parent pass with the shown menu to its bottom child, the
# parent's read surface carries a leftover inline `height: 28px` while its scrollHeight (89px)
# exceeds its clientHeight (36px) — the content overflows the row box and the child rows paint
# over the parent's second and third lines. Mechanism (design D6): the M4 effect writes the panel
# height imperatively on the toolbar DOM node (`menu.style.height`, the only inline-height writer);
# the wrap's slot-0 children are positionally reconciled divs — the toolbar in the edit branch and
# `.rich-block.rich-readonly` in the read branch share the element type, so React reuses the
# toolbar node as the read surface, swapping className/children but NOT clearing the imperative
# style that neither branch's JSX declares. The leak exists only on the «pass with OPEN menu →
# read» transition (a menu closed before the pass ends unmounts conditionally, the slot is empty
# and the read surface mounts fresh), which matches the operator's menu-bound reproduction; short
# blocks hide it behind min-height. This is a defect repair + geometry contract over the same
# carrier (delta-spec requirement «Pass switches keep block geometry at any nesting depth» with
# four scenarios incl. the editor-element identity across the menu toggle, design D6, proposal
# bullet, tasks §8 booked BEFORE any production edit; strict OpenSpec validation recomputed valid),
# so PHASE_STATUS returns from VERIFICATION to IMPLEMENTATION; the §7 POST PASS stays booked as
# history of that byte state and both gate reports will be re-booked with a fresh read-only review
# once §8 reaches its final bytes. Scope UNCHANGED: apps/web/src/main.tsx and
# tests/e2e/editor-menu.spec.ts are already in IMPLEMENTATION_SCOPE since iterations 1–2; style.css
# stays untouched (no CSS rule changes — the fix is React keying of the wrap's slot children).
# §8 verification flip (2026-10-11): §8 reached its byte state under test — red baseline
# 3 failed / 21 passed in tests/e2e/editor-menu.spec.ts (the first measurement's two TEST-side
# setup races — a row-length poll that cannot signal Ctrl+Tab completion — were fixed in test
# bytes only; the recorded baseline fails each new pin exactly at its directive assertion:
# parent height deltas 58px and 86px, clipped scrollHeight 89 > clientHeight 37), green 24/24
# focused after the D6 slot keys, standing four-suite run 47 passed / 1 skipped (1.9m), typecheck
# and build:web exit 0 (new JS hash index-D6KtNuCJ.js, CSS unchanged), pnpm verify green on every
# component attributable to this carrier (audit PASS; vitest 420 passed / 1 failed — exactly the
# carried UPSTREAM_PARSER_ORACLE_MISSING, phase-quality-gate.test.ts 16/16 standalone in that
# run), full fresh-server e2e 138 passed / 1 skipped (7.3m) with the pre-existing backlink-panel
# pin as the only skip, strict OpenSpec validation 24 passed / 0 failed recomputed at the flip.
# PHASE_STATUS returns to VERIFICATION for a fresh read-only POST review and the machine-hashed
# re-booking of both gate reports over these bytes.
# «add-block-structure-keys» was archived on 2026-10-11 by explicit operator instruction
# («Архивируй чейндж и мержи в main») after three delivered iterations over one carrier:
# the five structural keyboard operations with their protocol/worker anchor extension (86f3f26),
# the outside-click pass exit (09b091d), and the D6 slot-key block-geometry repair (f4733d4);
# the branch closed with a green machine phase:post (GATE_STATUS: PASS, archiveAllowed: true)
# over both gate reports machine-hashed a final time after the tasks §8.5 tick; see
# openspec/changes/archive/2026-10-11-add-block-structure-keys/evidence/post-implementation-gate.json.
# The editor-ui main spec absorbed the delta's five ADDED requirements (neighbor blocks created
# from the editing-pass keyboard, Escape removing an empty childless block and releasing focus,
# nesting keys moving the edited block one level, a click outside the block ending the editing
# pass, and pass switches keeping block geometry at any nesting depth; specsUpdated: 5 added),
# strict validation re-measured 23 passed / 0 failed after the sync. Control returns to
# HANDOFF_REQUIRED with ACTIVE_CHANGE still naming the archived change; in this terminal state
# `check:phase-gate` reports FAIL only because the archived change no longer lives under
# openspec/changes/ — an expected state, not a regression. No next phase is opened
# automatically: a new carrier requires a separate operator-directed handoff checkpoint.
# Historical control: PHASE_STATUS: VERIFICATION
# Historical control: BASE_COMMIT: c45daa4899ecb98bc008221b5dbce00e221ffac3
# Historical control: IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
# Historical control: TEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k
# Historical control: REVIEW_MODEL: Qwen3.8-Flash-Next-262k
# Historical control: PRE_IMPLEMENTATION_GATE: REQUIRED
# Historical control: POST_IMPLEMENTATION_GATE: REQUIRED
# Historical control: NEXT_PHASE_ALLOWED: false
# Historical control: ARCHIVE_ALLOWED: false

# Scope for `add-block-structure-keys` (ACTIVE_PHASE 07), measured against BASE_COMMIT c45daa4 — the
# protocol surface, the worker's command translation, the renderer's key wiring and this control record.
# Everything else is NOT in scope: no outliner package edit, no graph-db/graph-client edit, no SQLite
# schema or migration, no style.css change (structural keys need no CSS), no desktop shell edit. The
# two unit suites are listed because they gain the red-first anchor/settle contract tests; the new e2e
# suite is created by task 2.1. Standing suites are expected to pass unmodified — any edit to them
# beyond a mechanical import/prelude fix would be a STOP and a scope re-record; the second iteration
# re-records exactly that: tests/e2e/editor-menu.spec.ts joins the scope for the outside-click
# pass-exit pins (tasks §7) while its standing tests stay untouched.
# Historical IMPLEMENTATION_SCOPE:
# Historical scope: apps/web/src/main.tsx
# Historical scope: packages/domain/src/editor-protocol.ts
# Historical scope: packages/graph-worker/src/editor-runtime.ts
# Historical scope: tests/unit/editor-runtime.test.ts
# Historical scope: tests/unit/editor-worker.test.ts
# Historical scope: tests/e2e/block-structure-keys.spec.ts
# Historical scope: tests/e2e/editor-menu.spec.ts
# Historical scope: openspec/changes/add-block-structure-keys/**

# Historical PROCESS_CONTROL_SCOPE:
# Historical scope: docs/phase-control/CURRENT_PHASE.md
# Historical scope: openspec/specs/editor-ui/**

# Operator-directed dependency maintenance handoff, 2026-10-12. Previous carrier
# add-block-structure-keys is archived. No new product phase is started.
# GPT-6 is the honest model family supplied to this Codex session; frontier is
# the class description recognised by the existing gate, not an alias to Qwen.
# Historical control: ACTIVE_CHANGE: update-compatible-dependencies
# Historical control: ACTIVE_PHASE: CONTROL
# Historical control: PHASE_STATUS: VERIFICATION
# Historical control: BASE_COMMIT: 21392bc4afdf76e237a80559f5a8f0eca04334ec
# Historical control: IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
# Historical control: TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
# Historical control: REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
# Historical control: PRE_IMPLEMENTATION_GATE: REQUIRED
# Historical control: POST_IMPLEMENTATION_GATE: REQUIRED
# Historical control: NEXT_PHASE_ALLOWED: false
# Historical control: ARCHIVE_ALLOWED: true
# Historical control: IMPLEMENTATION_SCOPE:
# Historical control: - package.json
# Historical control: - pnpm-lock.yaml
# Historical control: - pnpm-workspace.yaml
# Historical control: - apps/desktop/package.json
# Historical control: - packages/desktop-cli-runtime/package.json
# Historical control: - packages/domain/package.json
# Historical control: - packages/graph-worker/package.json
# Historical control: - packages/remote-api/package.json
# Historical control: - packages/graph-db/package.json
# Historical control: - packages/editor-ui/package.json
# Historical control: - tsconfig.base.json
# Historical control: - tsconfig.json
# Historical control: - scripts/package-desktop.mjs
# Historical control: PROCESS_CONTROL_SCOPE:
# Historical control: - docs/phase-control/CURRENT_PHASE.md
# Historical control: - openspec/changes/update-compatible-dependencies/**
# Preserved pre-existing operator changes; admitted to audit, never edited here.
# Historical control: - .agents/skills/openspec-apply-change/SKILL.md
# Historical control: - .agents/skills/openspec-archive-change/SKILL.md
# Historical control: - .agents/skills/openspec-explore/SKILL.md
# Historical control: - .agents/skills/openspec-propose/SKILL.md
# Historical control: - .agents/skills/openspec-sync-specs/SKILL.md
# Historical control: - .agents/skills/openspec-update-change/SKILL.md
# Historical control: - .agents/skills/openspec-verify-change/SKILL.md
# Historical control: - .agents/skills/openspec-bulk-archive-change/SKILL.md
# Historical control: - .agents/skills/openspec-continue-change/SKILL.md
# Historical control: - .agents/skills/openspec-ff-change/SKILL.md
# Historical control: - .agents/skills/openspec-new-change/SKILL.md
# Historical control: - .agents/skills/openspec-onboard/SKILL.md
# Historical control: - .gigacode/skills/openspec-apply-change/SKILL.md
# Historical control: - .gigacode/skills/openspec-archive-change/SKILL.md
# Historical control: - .gigacode/skills/openspec-explore/SKILL.md
# Historical control: - .gigacode/skills/openspec-propose/SKILL.md
# Historical control: - .gigacode/skills/openspec-sync-specs/SKILL.md
# Historical control: - .gigacode/skills/openspec-update-change/SKILL.md
# Historical control: - .gigacode/skills/openspec-verify-change/SKILL.md

# Concurrent operator planning, read-only inputs; fingerprints recorded in maintenance evidence.
# Historical control: - openspec/changes/add-individual-block-folding/.openspec.yaml
# Historical control: - openspec/changes/add-individual-block-folding/design.md
# Historical control: - openspec/changes/add-individual-block-folding/evidence/project-analysis.md
# Historical control: - openspec/changes/add-individual-block-folding/evidence/prototype-check.md
# Historical control: - openspec/changes/add-individual-block-folding/evidence/visual-prototype.html
# Historical control: - openspec/changes/add-individual-block-folding/proposal.md
# Historical control: - openspec/changes/add-individual-block-folding/specs/editor-ui/spec.md
# Historical control: - openspec/changes/add-individual-block-folding/tasks.md

# Operator-directed transfer after completed dependency maintenance, 2026-10-13.
ACTIVE_CHANGE: integrate-individual-block-folding
ACTIVE_PHASE: 07
PHASE_STATUS: VERIFICATION
BASE_COMMIT: 21392bc4afdf76e237a80559f5a8f0eca04334ec
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family)
REVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false
IMPLEMENTATION_SCOPE:
- apps/web/src/main.tsx
- apps/web/src/style.css
- apps/web/src/session.ts
- apps/web/src/block-content-folding.ts
- apps/web/src/block-content-view.tsx
- tests/unit/block-content-folding.test.ts
- tests/unit/block-content-view.test.tsx
- tests/unit/session-codec.test.ts
- tests/property/block-content-folding-invariants.test.ts
- tests/property/session-zoom-invariants.test.ts
- tests/bdd/features/block-content-folding.feature
- tests/bdd/steps/block-content-folding.steps.ts
- tests/e2e/block-content-folding.spec.ts
PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- docs/source-map.md
- docs/VERIFICATION-LEDGER.md
- openspec/changes/integrate-individual-block-folding/**
- openspec/changes/add-individual-block-folding/evidence/implemented-three-cases.png
- openspec/changes/add-individual-block-folding/evidence/implemented-editor-menu.png
# Frozen pre-existing changes, read-only admission with exact hash preservation:
- .agents/skills/openspec-apply-change/SKILL.md
- .agents/skills/openspec-archive-change/SKILL.md
- .agents/skills/openspec-bulk-archive-change/SKILL.md
- .agents/skills/openspec-continue-change/SKILL.md
- .agents/skills/openspec-explore/SKILL.md
- .agents/skills/openspec-ff-change/SKILL.md
- .agents/skills/openspec-new-change/SKILL.md
- .agents/skills/openspec-onboard/SKILL.md
- .agents/skills/openspec-propose/SKILL.md
- .agents/skills/openspec-sync-specs/SKILL.md
- .agents/skills/openspec-update-change/SKILL.md
- .agents/skills/openspec-verify-change/SKILL.md
- .gigacode/skills/openspec-apply-change/SKILL.md
- .gigacode/skills/openspec-archive-change/SKILL.md
- .gigacode/skills/openspec-explore/SKILL.md
- .gigacode/skills/openspec-propose/SKILL.md
- .gigacode/skills/openspec-sync-specs/SKILL.md
- .gigacode/skills/openspec-update-change/SKILL.md
- .gigacode/skills/openspec-verify-change/SKILL.md
- apps/desktop/package.json
- openspec/changes/add-individual-block-folding/.openspec.yaml
- openspec/changes/add-individual-block-folding/design.md
- openspec/changes/add-individual-block-folding/evidence/project-analysis.md
- openspec/changes/add-individual-block-folding/evidence/prototype-check.md
- openspec/changes/add-individual-block-folding/evidence/visual-prototype.html
- openspec/changes/add-individual-block-folding/proposal.md
- openspec/changes/add-individual-block-folding/specs/editor-ui/spec.md
- openspec/changes/add-individual-block-folding/tasks.md
- openspec/changes/update-compatible-dependencies/.openspec.yaml
- openspec/changes/update-compatible-dependencies/design.md
- openspec/changes/update-compatible-dependencies/evidence/build-artifacts.json
- openspec/changes/update-compatible-dependencies/evidence/closeout.json
- openspec/changes/update-compatible-dependencies/evidence/dependency-versions.json
- openspec/changes/update-compatible-dependencies/evidence/initial-status.txt
- openspec/changes/update-compatible-dependencies/evidence/parity-environment-artifacts.json
- openspec/changes/update-compatible-dependencies/evidence/parity-environment-provenance.md
- openspec/changes/update-compatible-dependencies/evidence/post-implementation-gate.json
- openspec/changes/update-compatible-dependencies/evidence/pre-implementation-gate-config-amendment.json
- openspec/changes/update-compatible-dependencies/evidence/pre-implementation-gate-initial.json
- openspec/changes/update-compatible-dependencies/evidence/pre-implementation-gate.json
- openspec/changes/update-compatible-dependencies/evidence/preservation-verification.json
- openspec/changes/update-compatible-dependencies/evidence/preserved-concurrent-planning-hashes.json
- openspec/changes/update-compatible-dependencies/evidence/preserved-skill-hashes.json
- openspec/changes/update-compatible-dependencies/evidence/registry-outdated-after.json
- openspec/changes/update-compatible-dependencies/evidence/registry-outdated-before.json
- openspec/changes/update-compatible-dependencies/evidence/registry-outdated-final.json
- openspec/changes/update-compatible-dependencies/evidence/security-audit-after.json
- openspec/changes/update-compatible-dependencies/evidence/security-audit-before.json
- openspec/changes/update-compatible-dependencies/evidence/security-audit-final.json
- openspec/changes/update-compatible-dependencies/evidence/verification-environment-repair.txt
- openspec/changes/update-compatible-dependencies/evidence/verification-results.json
- openspec/changes/update-compatible-dependencies/evidence/verification-summary.md
- openspec/changes/update-compatible-dependencies/evidence/vitest-current-registry.json
- openspec/changes/update-compatible-dependencies/proposal.md
- openspec/changes/update-compatible-dependencies/tasks.md
- package.json
- packages/desktop-cli-runtime/package.json
- packages/domain/package.json
- packages/graph-db/package.json
- packages/graph-worker/package.json
- packages/remote-api/package.json
- pnpm-lock.yaml
- pnpm-workspace.yaml
- scripts/package-desktop.mjs
- tsconfig.base.json
- tsconfig.json
