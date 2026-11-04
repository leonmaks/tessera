import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const r='openspec/changes/unify-block-move-shortcuts',e=r+'/evidence';
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const out=e+'/integrity-repair-checkpoint';
if(existsSync(out))throw Error('Checkpoint already exists; never overwrite evidence');
const artifacts=['docs/phase-control/CURRENT_PHASE.md',...['proposal.md','design.md','tasks.md','specs/editor-ui/spec.md'].map(p=>r+'/'+p),...['pre-implementation-gate.json','post-implementation-gate.json','post-review.md','post-review-checks.json','post-snapshot-manifest.json','apply-progress.json','verification-status.json','verification-apply.json','openspec-verification.md'].map(p=>e+'/'+p)];
const snapshots={};
for(const p of artifacts){const q=out+'/'+p;mkdirSync(dirname(q),{recursive:true});copyFileSync(p,q);snapshots[p]={snapshot:q,sha256:sha(q)};}
const paths=['apps/web/src/block-actions.ts','apps/web/src/main.tsx','tests/unit/block-actions.test.ts','tests/e2e/block-actions-menu.spec.ts','tests/e2e/block-structure-keys.spec.ts','tests/e2e/editor-menu.spec.ts','tests/unit/block-reorder-actions.test.ts','tests/unit/block-move-shortcuts.test.ts','tests/property/block-move-shortcuts.test.ts','tests/e2e/block-move-shortcuts.spec.ts','tests/bdd/features/block-move-shortcuts.feature','tests/bdd/steps/block-move-shortcuts.steps.ts','tests/unit/block-navigation.test.ts','tests/property/block-navigation.test.ts','tests/e2e/block-navigation.spec.ts','tests/bdd/features/block-navigation.feature','tests/bdd/steps/block-navigation.steps.ts'];
writeFileSync(e+'/integrity-repair-manifest.json',JSON.stringify({reason:'STALE_PRE_FINGERPRINT; preserve rejected evidence, freeze final code; evidence-only repair',snapshots,frozenImplementation:Object.fromEntries(paths.map(p=>[p,sha(p)]))},null,2)+'\n');
console.log(`Preserved ${artifacts.length} immutable artifacts and froze ${paths.length} source/test hashes.`);
