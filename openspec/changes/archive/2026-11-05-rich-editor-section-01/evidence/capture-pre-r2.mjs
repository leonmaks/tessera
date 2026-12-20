import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const base='openspec/changes/rich-editor-section-01';
const files=[...['proposal.md','design.md','tasks.md','tdd.md','specs/editor-ui/spec.md','bdd/rich-editor-section-01.feature','evidence/inherited-dirty-baseline.json','evidence/inherited-longpaths-supplement.json','evidence/details-version.json','evidence/native-runtime-feasibility.md','evidence/java21-package.json'].map(p=>`${base}/${p}`),'docs/phase-control/CURRENT_PHASE.md','upstream/baseline.json','packages/editor-ui/src/rich-block-editor.tsx','packages/editor-ui/src/index.ts','packages/editor-ui/package.json','packages/domain/src/rich-document.ts','apps/web/src/main.tsx','apps/web/src/rich-readonly-view.tsx','apps/web/src/style.css','pnpm-lock.yaml','openspec/specs/editor-ui/spec.md','.reference/logseq/src/main/frontend/worker/undo_redo.cljs','.reference/logseq/src/main/frontend/worker/sync/apply_txs.cljs','.reference/logseq/src/test/frontend/worker/undo_redo_test.cljs'];
const output=`${base}/evidence/pre-r2-snapshots`;
if(existsSync(output))throw new Error('SNAPSHOT_ALREADY_EXISTS');
const snapshots={};
for(const source of files){const bytes=readFileSync(source);const dest=`${output}/${source.replace(/^\.reference\//,'reference/')}`;mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes);snapshots[dest]={source,sha256:createHash('sha256').update(bytes).digest('hex')};}
writeFileSync(`${base}/evidence/pre-r2-manifest.json`,JSON.stringify({capturedAt:new Date().toISOString(),snapshots},null,2)+'\n');
console.log(`Captured ${files.length} immutable PRE inputs.`);
