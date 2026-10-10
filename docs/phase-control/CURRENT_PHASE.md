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
# authorized until this change records an eligible PRE PASS.
ACTIVE_CHANGE: add-journal-and-pages-navigation
# ACTIVE_PHASE "04" names the primary contract surface this carrier modifies — the tasks-journals capability
# (canonical-date addressability of a day, the `/journal` feed of non-empty days and its virtual tree derived from
# block attachment, and the disjoint ordinary-page / journal-day navigation namespaces). The editor-ui capability
# gains shareable first-party page URLs and a dedicated ordinary-page navigator, and desktop-cli-runtime gains the
# first-party route serving rule with renderer trust over the same closed set; both are covered by the scope
# sections below. `editorCommandSchema` and `editorSnapshotSchema` are untouched (the snapshot already exposes the
# optional `journalDate` that defines the split), the semantic `journal.get` surface (`:journal/display`),
# plugin-host, remote-api, sync and query-engine surfaces stay intact, and the pinned empty-day removal,
# calendar-marking and date-format requirements are regression-checked without editing their expectations.
# This does NOT reopen any archived carrier or the roadmap: NEXT_PHASE_ALLOWED stays false.
ACTIVE_PHASE: 04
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
PHASE_STATUS: HANDOFF_REQUIRED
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
# commits, index, worktree and untracked files by scripts/phase-quality-gate.mjs).
BASE_COMMIT: 0561abb33ed5248d08867a4011cb82ff9faa1333
IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k
TEST_FIX_MODEL: Qwen3.8-Flash-Next-262k
# REVIEW_MODEL is re-recorded at the honestly available class after the archived tier-2 policy decision; higher classes
# stay eligible (the gate compares tiers with >=) and remain required for escalation cases when actually available.
REVIEW_MODEL: Qwen3.8-Flash-Next-262k
PRE_IMPLEMENTATION_GATE: REQUIRED
POST_IMPLEMENTATION_GATE: REQUIRED
# No next phase exists: the roadmap ended with the archived Phase 14, and this corrective carrier running
# under the phase-04 policy does not open a Phase 15. Any follow-on work requires its own operator handoff.
NEXT_PHASE_ALLOWED: false
# Archive becomes eligible only after add-journal-and-pages-navigation's own PRE and POST gates pass.
ARCHIVE_ALLOWED: false
MODEL_SWITCH_POLICY: single-model review policy at the honestly available class (Qwen tier 2) — see archive/2026-10-08-harden-review-tier-2-eligibility/evidence/operator-review-tier-decision-2026-10-08.md, extending operator-self-review-decision-2026-09-29.md

# Scope for `add-journal-and-pages-navigation` (ACTIVE_PHASE 04), measured against BASE_COMMIT 0561abb.
# PRODUCT-shaped and deliberately narrow per design D1–D8: one DOM-free route grammar
# (packages/domain/src/routes.ts plus its re-export in packages/domain/src/index.ts — the closed AppRoute table,
# parseRoute/hrefFor/isFirstPartyPath and the shared canonical-date check), the web shell (apps/web/src/** —
# router.ts History adapter with delegated click interception, route-resolved page identity, the /journal feed and
# virtual day tree, the /pages navigator and page screen, the sidebar namespace split, the not-found state and the
# style.css rules), the desktop runtime policy (packages/desktop-cli-runtime/src/shell-routes.ts plus
# desktop-policy.ts::trustedRenderer) and its single consumer (apps/desktop/src/main.ts — protocol.handle serving
# index.html for first-party routes only). Everything else — packages/graph-worker (no command or schema change is
# needed: the snapshot already carries the optional journalDate that defines the split), packages/outliner,
# packages/graph-client, packages/editor-ui, packages/domain/src/editor-protocol.ts, playwright*.config.ts,
# cucumber.mjs, the semantic `journal.get` surface (`:journal/display`), plugin-host/remote-api/sync/query-engine
# surfaces and SQLite schema/migrations — is NOT in scope; root-cause evidence pointing there is a STOP for a
# design amendment plus a fresh PRE, never an in-flight widening. The web-hosting rewrite requirement (a deep link
# must fall back to index.html on static hosting) is registered as a deployment note in docs/DESKTOP.md instead of
# being silently assumed.
# The future archive directory is listed in advance per precedent; if the archive tool stamps a different date the
# listed path is aligned by operator-approved planned repair.
# openspec/specs/tasks-journals/**, openspec/specs/editor-ui/** and openspec/specs/desktop-cli-runtime/** are
# listed only for the archive-time sync (tasks-journals: 4 ADDED; editor-ui: 2 ADDED; desktop-cli-runtime: 1 ADDED).
# docs/COMPATIBILITY-MATRIX.md stays untouched (this carrier adds no compatibility level and produces no
# upstream-execution evidence); docs/VERIFICATION-LEDGER.md and docs/DESKTOP.md carry the registration rows
# (task 4.2). `restore-parser-oracle` remains a non-active planning handoff carrying
# UPSTREAM_PARSER_ORACLE_MISSING; this handoff authorizes nothing for it.
IMPLEMENTATION_SCOPE:
- packages/domain/src/**
- packages/desktop-cli-runtime/src/**
- apps/web/src/**
- apps/desktop/src/**
- tests/**

PROCESS_CONTROL_SCOPE:
- docs/phase-control/CURRENT_PHASE.md
- docs/VERIFICATION-LEDGER.md
- docs/DESKTOP.md
- openspec/changes/add-journal-and-pages-navigation/**
- openspec/changes/archive/2026-10-10-add-journal-and-pages-navigation/**
- openspec/specs/tasks-journals/**
- openspec/specs/editor-ui/**
- openspec/specs/desktop-cli-runtime/**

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
