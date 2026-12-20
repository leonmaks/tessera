import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
const directory='openspec/changes/rich-editor-section-01/evidence';
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const git=(args,cwd=process.cwd())=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{cwd,encoding:'utf8'}).trim();
const initial=JSON.parse(readFileSync(`${directory}/inherited-dirty-baseline.json`,'utf8')),supplement=JSON.parse(readFileSync(`${directory}/inherited-longpaths-supplement.json`,'utf8'));
const inherited={...initial.fingerprints,...supplement.fingerprints},mismatches=[];
for(const[path,expected]of Object.entries(inherited)){const actual=existsSync(path)?hash(path):null;if(actual!==expected)mismatches.push(path);}
let snapshots=0;for(const revision of ['r2','r3']){const manifest=JSON.parse(readFileSync(`${directory}/pre-${revision}-manifest.json`,'utf8'));for(const[path,item]of Object.entries(manifest.snapshots)){snapshots++;if(!existsSync(path)||hash(path)!==item.sha256)mismatches.push(path);}}
const head=git(['rev-parse','HEAD']),pin=JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit,upstream=git(['rev-parse','HEAD'],'.reference/logseq'),upstreamChanges=git(['diff','--name-only','--'],'.reference/logseq');
// BASE_COMMIT stays frozen across external commits; ancestry and every inherited byte remain mandatory.
let baseIsAncestor=true;try{git(['merge-base','--is-ancestor',initial.baseCommit,head]);}catch{baseIsAncestor=false;mismatches.push('frozen BASE_COMMIT is not an ancestor of HEAD');}
if(pin!==upstream||upstreamChanges)mismatches.push('upstream tracked sources');
const result={status:mismatches.length?'FAIL':'PASS',checkedAt:new Date().toISOString(),baseCommit:initial.baseCommit,observedHead:head,baseIsAncestor,upstreamPin:upstream,inheritedPaths:Object.keys(inherited).length,immutablePreSnapshots:snapshots,upstreamTrackedChanges:upstreamChanges?upstreamChanges.split('\n'):[],mismatches};
writeFileSync(`${directory}/integrity-final.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));if(mismatches.length)process.exitCode=1;
