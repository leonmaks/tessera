# Bulk archive — 2026-11-04

Operator selected all changes with every tracked task checked. Archived24 changes; four incomplete changes remain open.

Production/test/dependency/baseline files were preserved byte-for-byte (558 fingerprints). All3906 relocated files match their source hashes. No application/profile action or commit was performed.

## Archived changes

- `update-compatible-dependencies` → `openspec/changes/archive/2026-11-04-update-compatible-dependencies`
- `integrate-individual-block-folding` → `openspec/changes/archive/2026-11-04-integrate-individual-block-folding`
- `refine-basic-editing-blocks` → `openspec/changes/archive/2026-11-04-refine-basic-editing-blocks`
- `align-journal-blocks-with-unit-card` → `openspec/changes/archive/2026-11-04-align-journal-blocks-with-unit-card`
- `retain-journal-block-height-and-inline-disclosure` → `openspec/changes/archive/2026-11-04-retain-journal-block-height-and-inline-disclosure`
- `set-default-system-font-stack` → `openspec/changes/archive/2026-11-04-set-default-system-font-stack`
- `refine-journal-lines-and-text-clipping` → `openspec/changes/archive/2026-11-04-refine-journal-lines-and-text-clipping`
- `apply-upper-brush-block-hover` → `openspec/changes/archive/2026-11-04-apply-upper-brush-block-hover`
- `grow-journal-blocks-during-input` → `openspec/changes/archive/2026-11-04-grow-journal-blocks-during-input`
- `refine-journal-appearance-and-sidebar-toggle` → `openspec/changes/archive/2026-11-04-refine-journal-appearance-and-sidebar-toggle`
- `refine-editor-menu-surface` → `openspec/changes/archive/2026-11-04-refine-editor-menu-surface`
- `add-block-control-panel` → `openspec/changes/archive/2026-11-04-add-block-control-panel`
- `align-descendant-marker-with-guide` → `openspec/changes/archive/2026-11-04-align-descendant-marker-with-guide`
- `add-journal-block-types` → `openspec/changes/archive/2026-11-04-add-journal-block-types`
- `use-24-hour-time-inputs` → `openspec/changes/archive/2026-11-04-use-24-hour-time-inputs`
- `add-lazy-antd-meeting-time-picker` → `openspec/changes/archive/2026-11-04-add-lazy-antd-meeting-time-picker`
- `replace-antd-meeting-time-picker` → `openspec/changes/archive/2026-11-04-replace-antd-meeting-time-picker`
- `refine-meeting-time-range` → `openspec/changes/archive/2026-11-04-refine-meeting-time-range`
- `fix-meeting-popover-interactions` → `openspec/changes/archive/2026-11-04-fix-meeting-popover-interactions`
- `fix-meeting-time-selection-and-reset` → `openspec/changes/archive/2026-11-04-fix-meeting-time-selection-and-reset`
- `add-block-actions-menu` → `openspec/changes/archive/2026-11-04-add-block-actions-menu`
- `add-block-reorder-actions` → `openspec/changes/archive/2026-11-04-add-block-reorder-actions`
- `unify-block-move-shortcuts` → `openspec/changes/archive/2026-11-04-unify-block-move-shortcuts`
- `preserve-rich-article-paste` → `openspec/changes/archive/2026-11-04-preserve-rich-article-paste`

## Specification synchronization

Five specifications synchronized: editor-ui, render-subscriptions, transaction-engine, journal-block-types (new), parser-references. Existing titles/Purpose and unmentioned scenarios preserved. Two explicitly retired keyboard requirements removed; later Alt movement contract retained. Scoped precedence records successive operator decisions.

Superseded content intentionally omitted from current specs, retained in archive:

- retain-journal-block-height-and-inline-disclosure / Journal bottom edge remains rounded and operable: Square upper brush and sage edge supersede rounded blue visual; surviving interactions in later sizing requirements.
- set-default-system-font-stack: Replaced by refine-journal-appearance-and-sidebar-toggle: bundled Inter only.
- add-lazy-antd-meeting-time-picker: Ant-specific implementation replaced by replace-antd-meeting-time-picker; surviving capture contracts specified by first-party requirements.

## Validation

- Strict OpenSpec:30 passed,0 failed.
- Specification check:26 capabilities OK.
- Architecture boundaries:OK.
- Safe phase audit:PASS.
- Relocation/no-nesting/spec-draft/preserved-file integrity:PASS.
- Fresh independent administrative PRE:PASS. Final independent administrative POST and archive-aware active PRE are recorded separately; this summary does not replace their verdicts.

## Remaining work

- add-keyboard-shortcuts-dialog:3/5; existing Settings conflict and final acceptance/POST remain pending.
- add-individual-block-folding:0/16; existing plan unchanged.
- add-sberos-portable-desktop:22/32.
- restore-parser-oracle:0/7.

The active change/phase/status/base/model assignments and archive/next-phase locks remain unchanged. Historical review reports and inherited manifests remain immutable. The original active PRE is preserved as historical-active-pre.json; a fresh relocation-aware review supersedes it for archive administration. No new production approval or compatibility claim is made.
