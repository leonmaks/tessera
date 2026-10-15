import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import cp from 'node:child_process';

const evidence='openspec/changes/repair-project-journal-query-budget/evidence';
const snapshotRoot=`${evidence}/post-review-snapshots`;
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const check=map=>Object.entries(map).filter(([file,expected])=>!fs.existsSync(file)||hash(file)!==expected).map(([file])=>file);
const pre=read(`${evidence}/pre-implementation-gate.json`);
const original=read(`${evidence}/pre-original-fail.json`);
const amended=read(`${evidence}/pre-amended-fail.json`);
const uiPath='openspec/changes/add-project-tree-and-shared-journal/evidence/pre-implementation-gate.json';
const ui=read(uiPath);
const sourceManifest=read(`${evidence}/source-preservation.json`);
const prerequisitePath='openspec/changes/add-project-tree-and-shared-journal/evidence/ui-prerequisite-preservation.json';
const prerequisites=read(prerequisitePath);
const worker='packages/graph-worker/src/workspace-queries.ts';
const saved=`${evidence}/workspace-queries.original.ts`;
const preSources=read(`${evidence}/pre-tombstone-artifact-sources.json`);
const drift=map=>check(map);
const integrity={reviewerContext:'fresh-read-only',reviewSession:'/root/query_budget_post',
  head:cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),upstreamCommit:read('upstream/baseline.json').commit,
  preSha256:hash(`${evidence}/pre-implementation-gate.json`),preCount:Object.keys(pre.reviewedArtifacts).length,preDrift:drift(pre.reviewedArtifacts),
  originalFailSha256:hash(`${evidence}/pre-original-fail.json`),originalFailDrift:drift(original.reviewedArtifacts),
  amendedFailSha256:hash(`${evidence}/pre-amended-fail.json`),amendedFailDrift:drift(amended.reviewedArtifacts),
  uiPreSha256:hash(uiPath),uiPreCount:Object.keys(ui.reviewedArtifacts).length,uiPreDrift:drift(ui.reviewedArtifacts),
  sourceCount:Object.keys(sourceManifest).length,sourceManifestSha256:hash(`${evidence}/source-preservation.json`),sourceDrift:drift(sourceManifest),
  prerequisiteCount:Object.keys(prerequisites).length,prerequisiteManifestSha256:hash(prerequisitePath),prerequisiteDrift:drift(prerequisites),
  originalWorkerSha256:hash(saved),sourceManifestOriginalWorker:sourceManifest[worker],prerequisiteManifestOriginalWorker:prerequisites[worker],uiPreOriginalWorker:ui.reviewedArtifacts[worker],currentWorkerSha256:hash(worker),
  originalFeatureSha256:hash('tests/bdd/features/project-journals.feature'),
  currentVersusPreDrift:Object.entries(preSources).filter(([file,item])=>!fs.existsSync(file)||hash(file)!==item.sha256).map(([file])=>file)};
const expected={head:'ff007f57ceb98d8781077014dafb220474541412',upstreamCommit:'be800f171172c259d4dd942346e4d247a0783738',preSha256:'0a6e4f369d093e1b78ddb4f726eef11c28132137a56c6a97e3b43f76795769fe',originalFailSha256:'c467e9155ce1ef154acb97f622ee9ff763d57888d8ad7b695d0a4d4a1725dc53',amendedFailSha256:'dcbcdcb4dc757a8b722e8e4f400ea4e4ec6159a0bbfef28b2231f204d0d53435',originalFeatureSha256:'4ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9'};
for(const [key,value] of Object.entries(expected))if(integrity[key]!==value)throw Error(`INTEGRITY_CONFLICT ${key}`);
if(integrity.preCount!==3336||integrity.sourceCount!==90||integrity.prerequisiteCount!==1354||integrity.preDrift.length||integrity.originalFailDrift.length||integrity.amendedFailDrift.length)throw Error('HISTORICAL_FINGERPRINT_DRIFT');
if(JSON.stringify(integrity.uiPreDrift)!==JSON.stringify([worker])||integrity.originalWorkerSha256!==ui.reviewedArtifacts[worker])throw Error('UI_HISTORICAL_PRESERVATION_CONFLICT');
if(JSON.stringify(integrity.sourceDrift)!==JSON.stringify([worker])||JSON.stringify(integrity.prerequisiteDrift)!==JSON.stringify([worker])||integrity.originalWorkerSha256!==sourceManifest[worker]||integrity.originalWorkerSha256!==prerequisites[worker])throw Error('SOURCE_PRESERVATION_CONFLICT');
if(fs.existsSync(snapshotRoot))throw Error('SNAPSHOT_DESTINATION_NOT_NEW');
const mutable=new Set(Object.keys(preSources));
for(const file of [...Object.keys(sourceManifest),...Object.keys(prerequisites)])if(/^(apps|packages|tests|docs|scripts|upstream)\//.test(file))mutable.add(file);
const excluded=new Set(['node_modules','.git','dist','test-results','playwright-report']);
const walk=directory=>{for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const file=`${directory}/${entry.name}`;if(entry.isDirectory()){if(!excluded.has(entry.name)&&!entry.name.includes('snapshot'))walk(file);}else if(entry.isFile())mutable.add(file);}};
for(const directory of ['apps','packages','tests','docs','scripts','upstream','openspec/specs','openspec/changes/repair-project-journal-query-budget','openspec/changes/add-project-tree-and-shared-journal'])walk(directory);
for(const file of ['AGENTS.md','package.json','pnpm-lock.yaml','tsconfig.json','vitest.config.ts','playwright.config.ts','playwright.electron.config.ts','cucumber.mjs'])if(fs.existsSync(file))mutable.add(file);
// Immutable predecessor snapshots and archives stay directly fingerprinted. Every live current
// source, plan, control and evidence file is copied once; no nested snapshots or self-report cycle.
const fingerprints={...prerequisites,...original.reviewedArtifacts,...amended.reviewedArtifacts,...ui.reviewedArtifacts,...pre.reviewedArtifacts};
const index={};
for(const file of [...mutable].sort()){
  const destination=`${snapshotRoot}/${file}`;
  fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);
  const sha256=hash(destination);if(hash(file)!==sha256)throw Error(`COPY_DRIFT ${file}`);
  index[file]={snapshot:destination,sha256};delete fingerprints[file];fingerprints[destination]=sha256;
}
integrity.snapshotCount=Object.keys(index).length;
fs.writeFileSync(`${evidence}/post-review-artifact-sources.json`,JSON.stringify(index,null,2)+'\n');
fs.writeFileSync(`${evidence}/post-review-integrity.json`,JSON.stringify(integrity,null,2)+'\n');
for(const file of [`${evidence}/post-review-artifact-sources.json`,`${evidence}/post-review-integrity.json`])fingerprints[file]=hash(file);
fs.writeFileSync(`${evidence}/post-review-fingerprints.json`,JSON.stringify(Object.fromEntries(Object.entries(fingerprints).sort()),null,2)+'\n');
console.log(JSON.stringify({...integrity,fingerprintCount:Object.keys(fingerprints).length},null,2));
