# Rejected guessed direct package entry

First direct comparison failed before oracle execution with ERR_MODULE_NOT_FOUND import-meta-resolve. The visible node_modules/@logseq/nbb-logseq directory is a copied package without its dependency context, whereas the installed .bin shim points at the actual .pnpm package. Original command uses that shim; its executed Node path was captured in observation/events.jsonl. Preserve this FAIL; do not use a guessed direct package entry, alter upstream packages or install anything.

Corrected small counterfactual invokes the existing installed nbb-logseq.cmd shim directly with the same cwd, argv and local .bin PATH entries. This removes only package-manager orchestration and keeps the exact existing native entry/dependency context. One45s/capped-output invocation, no further experiments or profiles. Full native JSON must equal the original saved observation. Historical30.782ms slow boundary remains unproven.
