# Reviewed completion order

1. Verify implementation only with seven of nine tasks checked. The two pending tasks are POST and sync/archive.
2. Record the fresh read-only POST verdict and immutable artifact map before changing the control record to VERIFICATION. Run the actual POST gate. Record the result before authorizing archive.
3. Sync the editor-ui delta only after POST PASS: exactly two full MODIFIED requirements, 135 total, 133 unrelated blocks plus title and Purpose byte-identical. Apply the reviewed before/after hashes. Validate OpenSpec and run actual POST again.
4. Inspect the OpenSpec archive workflow and ensure the resolved, same-drive archive destination does not already exist, is within the designated archive directory, and neither source nor archive parent is a reparse point. Preserve original report and manifest bytes. Move once; update the task and control only after the move.
5. Check the relocated immutable artifacts by exact leading-prefix replacement; keep archived report and manifest payloads unchanged. Verify live final-source and inherited fingerprints, upstream pin, scope, final strict validation, and locked audit. A separate fresh read-only reviewer must check this evidence before final completion.

No Git writes or authorization of the next phase. A required check failure stops advancement until its cause is fixed within scope and fresh review obtained as applicable.

The optional OpenSpec archive instruction suggests a Git commit. This workspace grants read-only access to .git and contains inherited dirty paths, so no commit is attempted. The acceptance, parity and regression evidence is frozen by the reviewed manifests before the checked local archive move.
