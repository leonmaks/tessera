import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
const active = 'openspec/changes/refine-basic-editing-blocks';
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const manifest = JSON.parse(readFileSync(`${active}/evidence/preserved-dependencies.json`, 'utf8'));
const failures = [];
for (const [path, hash] of Object.entries(manifest.files)) {
  if (!existsSync(path) || digest(path) !== hash) failures.push(path);
}
const env = {...process.env, GIT_CONFIG_COUNT:'2', GIT_CONFIG_KEY_0:'core.fsmonitor', GIT_CONFIG_VALUE_0:'false', GIT_CONFIG_KEY_1:'core.longpaths', GIT_CONFIG_VALUE_1:'true'};
const git = args => execFileSync('git', args, {encoding:'utf8', env, maxBuffer:32*1024*1024});
const inventory = [...new Set([...git(['ls-files','-z']).split('\0'), ...git(['ls-files','--others','--exclude-standard','-z']).split('\0')].filter(Boolean))];
const mutable = new Set(['apps/web/src/main.tsx','apps/web/src/style.css','docs/phase-control/CURRENT_PHASE.md','openspec/specs/editor-ui/spec.md']);
const uncovered = inventory.filter(path => !path.startsWith(`${active}/`) && !mutable.has(path) && !(path in manifest.files));
const snapshots = ['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/block-content-view.tsx','apps/web/src/block-content-folding.ts','apps/web/src/icons.tsx','openspec/specs/editor-ui/spec.md'];
const snapshotMismatches = snapshots.filter(path => digest(path) !== digest(`${active}/evidence/baseline/${path}`));
const reference = JSON.parse(readFileSync(`${active}/evidence/reference.json`, 'utf8'));
const result = {checkedAt:new Date().toISOString(), manifestFiles:Object.keys(manifest.files).length, manifestSha256:digest(`${active}/evidence/preserved-dependencies.json`), failures, uncovered, snapshotMismatches, frozenBase:manifest.baseCommit, baseResolved:git(['rev-parse',`${manifest.baseCommit}^{commit}`]).trim(), upstreamPin:JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit, referenceHashMatches:digest(`${active}/evidence/unit-card.html`)===reference.sha256, originalReferenceHashMatches:existsSync(reference.source)?digest(reference.source)===reference.sha256:null};
console.log(JSON.stringify(result,null,2));
process.exitCode = failures.length || uncovered.length || snapshotMismatches.length || !result.referenceHashMatches || result.frozenBase!==result.baseResolved ? 1 : 0;
