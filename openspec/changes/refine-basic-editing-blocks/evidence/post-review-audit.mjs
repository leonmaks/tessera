import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const active = 'openspec/changes/refine-basic-editing-blocks';
const evidence = `${active}/evidence`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const manifest = JSON.parse(readFileSync(`${evidence}/preserved-dependencies.json`, 'utf8'));
const env = {...process.env, GIT_CONFIG_COUNT:'2', GIT_CONFIG_KEY_0:'core.fsmonitor', GIT_CONFIG_VALUE_0:'false', GIT_CONFIG_KEY_1:'core.longpaths', GIT_CONFIG_VALUE_1:'true'};
const git = args => execFileSync('git', args, {encoding:'utf8', env, maxBuffer:32*1024*1024});
const candidate = ['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/basic-block-presentation.ts','apps/web/src/basic-block-view.tsx','tests/unit/basic-block-presentation.test.ts','tests/unit/basic-block-view.test.tsx','tests/e2e/basic-journal-blocks.spec.ts','tests/bdd/features/basic-journal-blocks.feature','tests/bdd/steps/basic-journal-blocks.steps.ts'];
if (process.argv.includes('--freeze')) {
  const paths = [...candidate,'docs/phase-control/CURRENT_PHASE.md',`${active}/proposal.md`,`${active}/design.md`,`${active}/tasks.md`,`${active}/specs/editor-ui/spec.md`,'openspec/specs/editor-ui/spec.md'];
  const files = {};
  for (const path of paths) { const target=`${evidence}/post-review-snapshots/${path}`; if(existsSync(target))throw new Error(`Refusing to replace ${target}`); mkdirSync(dirname(target),{recursive:true});copyFileSync(path,target);files[path]=hash(path); }
  writeFileSync(`${evidence}/post-review-candidate-start.json`,JSON.stringify({checkedAt:new Date().toISOString(),files},null,2)+'\n');
}
const start = JSON.parse(readFileSync(`${evidence}/post-review-candidate-start.json`,'utf8'));
const preservedFailures = Object.entries(manifest.files).filter(([path,expected])=>!existsSync(path)||hash(path)!==expected).map(([path])=>path);
const inventory = [...new Set([...git(['ls-files','-z']).split('\0'),...git(['ls-files','--others','--exclude-standard','-z']).split('\0')].filter(Boolean))];
const mutable = new Set([...candidate,'docs/phase-control/CURRENT_PHASE.md','openspec/specs/editor-ui/spec.md']);
const uncovered=inventory.filter(path=>!path.startsWith(`${active}/`)&&!mutable.has(path)&&!(path in manifest.files));
const pre = JSON.parse(readFileSync(`${evidence}/pre-implementation-gate.json`,'utf8'));
const preFailures=Object.entries(pre.reviewedArtifacts).filter(([path,expected])=>!existsSync(path)||hash(path)!==expected).map(([path])=>path);
const candidateChanges=candidate.filter(path=>!existsSync(path)||hash(path)!==start.files[path]);
const planChanges=['proposal.md','design.md','specs/editor-ui/spec.md'].filter(path=>hash(`${active}/${path}`)!==hash(`${evidence}/pre-review-snapshots/${active}/${path}`));
const ref=JSON.parse(readFileSync(`${evidence}/reference.json`,'utf8'));
const baseResolved=git(['rev-parse',`${manifest.baseCommit}^{commit}`]).trim();
const upstreamPin=JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit;
const canonicalUnchanged=hash('openspec/specs/editor-ui/spec.md')===hash(`${evidence}/baseline/openspec/specs/editor-ui/spec.md`);
const result={checkedAt:new Date().toISOString(),reviewSession:'/root/basic_blocks_post',manifestFiles:Object.keys(manifest.files).length,preservedFailures,uncovered,preFailures,candidateChanges,planChanges,baseResolved,upstreamPin,referenceCopyMatches:hash(`${evidence}/unit-card.html`)===ref.sha256,referenceOriginalMatches:existsSync(ref.source)?hash(ref.source)===ref.sha256:null,canonicalUnchanged};
result.status=preservedFailures.length||uncovered.length||preFailures.length||candidateChanges.length||planChanges.length||baseResolved!==manifest.baseCommit||upstreamPin!=='be800f171172c259d4dd942346e4d247a0783738'||!result.referenceCopyMatches||!canonicalUnchanged?'FAIL':'PASS';
console.log(JSON.stringify(result,null,2));
process.exitCode=result.status==='PASS'?0:1;
