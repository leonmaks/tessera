import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import cp from 'node:child_process';

const evidence='openspec/changes/repair-project-journal-query-budget/evidence';
const snapshots=`${evidence}/pre-tombstone-snapshots`;
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const check=map=>Object.entries(map).filter(([file,expected])=>!fs.existsSync(file)||hash(file)!==expected).map(([file])=>file);
const sources=read(`${evidence}/source-preservation.json`);
const prerequisitePath='openspec/changes/add-project-tree-and-shared-journal/evidence/ui-prerequisite-preservation.json';
const prerequisites=read(prerequisitePath);
const uiPath='openspec/changes/add-project-tree-and-shared-journal/evidence/pre-implementation-gate.json';
const ui=read(uiPath);
const amended=read(`${evidence}/pre-amended-fail.json`);
const historicalChecks={
  originalFailHash:hash(`${evidence}/pre-original-fail.json`),
  amendedFailHash:hash(`${evidence}/pre-amended-fail.json`),
  amendedFailArtifacts:Object.keys(amended.reviewedArtifacts).length,
  amendedFailDrift:check(amended.reviewedArtifacts),
  primaryEqualsAmended:hash(`${evidence}/pre-implementation-gate.json`)===hash(`${evidence}/pre-amended-fail.json`),
  uiPreHash:hash(uiPath),uiPreArtifacts:Object.keys(ui.reviewedArtifacts).length,uiPreDrift:check(ui.reviewedArtifacts)
};
const integrity={reviewerContext:'fresh-read-only',reviewSession:'/root/query_budget_pre_tombstone',
  head:cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),upstreamCommit:read('upstream/baseline.json').commit,
  sourceCount:Object.keys(sources).length,sourceManifestHash:hash(`${evidence}/source-preservation.json`),sourceDrift:check(sources),
  prerequisiteCount:Object.keys(prerequisites).length,prerequisiteManifestHash:hash(prerequisitePath),prerequisiteDrift:check(prerequisites),
  originalSourceMatches:hash('packages/graph-worker/src/workspace-queries.ts')===hash(`${evidence}/workspace-queries.original.ts`),
  originalFeatureHash:hash('tests/bdd/features/project-journals.feature'),historicalChecks};
if(integrity.head!=='ff007f57ceb98d8781077014dafb220474541412'||integrity.upstreamCommit!=='be800f171172c259d4dd942346e4d247a0783738'||!integrity.originalSourceMatches||integrity.sourceCount!==90||integrity.prerequisiteCount!==1354||integrity.sourceDrift.length||integrity.prerequisiteDrift.length||historicalChecks.amendedFailDrift.length||historicalChecks.uiPreDrift.length||!historicalChecks.primaryEqualsAmended||historicalChecks.originalFailHash!=='c467e9155ce1ef154acb97f622ee9ff763d57888d8ad7b695d0a4d4a1725dc53'||historicalChecks.amendedFailHash!=='dcbcdcb4dc757a8b722e8e4f400ea4e4ec6159a0bbfef28b2231f204d0d53435'||historicalChecks.uiPreHash!=='af5d6fd214557d78132f7c5d81c20e400b61e406f06ad9cd2f0fd532074d12f8'||integrity.originalFeatureHash!=='4ce44ae6ade1af0099edfe7790fb6a46a2cdbaad41193731edf6e1fb116b1fa9')throw Error('REVIEW_INTEGRITY_DRIFT');
if(fs.existsSync(snapshots))throw Error('SNAPSHOT_DESTINATION_NOT_NEW');
const fingerprints={...prerequisites,...ui.reviewedArtifacts,...amended.reviewedArtifacts};
const mutable=new Set([...Object.keys(read(`${evidence}/pre-review-artifact-sources.json`)),...Object.keys(sources)]);
for(const file of Object.keys(fingerprints))if(/^(apps|packages|tests|docs|scripts|upstream)\//.test(file))mutable.add(file);
for(const directory of ['openspec/specs','openspec/changes/add-project-tree-and-shared-journal']){
  const walk=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=`${dir}/${entry.name}`;if(entry.isDirectory()){if(!entry.name.includes('snapshots')&&entry.name!=='evidence')walk(file);}else mutable.add(file);}};
  walk(directory);
}
for(const directory of [evidence,'openspec/changes/add-project-tree-and-shared-journal/evidence'])for(const entry of fs.readdirSync(directory,{withFileTypes:true}))if(entry.isFile()&&entry.name!=='pre-implementation-gate.json')mutable.add(`${directory}/${entry.name}`);
for(const file of ['openspec/specs/render-subscriptions/spec.md',prerequisitePath,uiPath])mutable.add(file);
const sourceIndex={};
for(const file of [...mutable].sort()){
  const destination=`${snapshots}/${file}`;
  fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);
  if(hash(file)!==hash(destination))throw Error(`SNAPSHOT_DRIFT ${file}`);
  sourceIndex[file]={snapshot:destination,sha256:hash(destination)};
  delete fingerprints[file];fingerprints[destination]=hash(destination);
}
integrity.snapshotCount=Object.keys(sourceIndex).length;
fs.writeFileSync(`${evidence}/pre-tombstone-artifact-sources.json`,JSON.stringify(sourceIndex,null,2)+'\n');
fs.writeFileSync(`${evidence}/pre-tombstone-integrity.json`,JSON.stringify(integrity,null,2)+'\n');
for(const file of [`${evidence}/pre-tombstone-artifact-sources.json`,`${evidence}/pre-tombstone-integrity.json`,`${evidence}/pre-tombstone-capture.mjs`])fingerprints[file]=hash(file);
fs.writeFileSync(`${evidence}/pre-tombstone-fingerprints.json`,JSON.stringify(Object.fromEntries(Object.entries(fingerprints).sort()),null,2)+'\n');
console.log(JSON.stringify({...integrity,fingerprintCount:Object.keys(fingerprints).length},null,2));
