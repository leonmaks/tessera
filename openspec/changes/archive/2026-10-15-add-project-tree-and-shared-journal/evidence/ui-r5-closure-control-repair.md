# Post-closure control path correction

The first post-closure safe audit failed because ACTIVE_CHANGE still named the removed active directory. scripts/phase-quality-gate.mjs validates directory existence even with HANDOFF_REQUIRED. Corrected only this metadata to archive/2026-10-15-add-project-tree-and-shared-journal, matching prior closed-phase convention. No gate, report, production source, assertion, baseline or model policy changes. The first FAIL log remains ui-r5-post-closure-audit.log. A distinct rerun and fresh read-only closure review are required before task8.2 completion.
