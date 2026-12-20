import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {relative,resolve} from 'node:path';
const root=process.cwd(),base=relative(root,resolve(fileURLToPath(import.meta.url),'../..')).replaceAll('\\','/');
const read=path=>readFileSync(path,'utf8'),hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex'),json=path=>JSON.parse(read(path));
const relocation=json(`${base}/evidence/archive-relocation.json`),map=path=>path===relocation.oldRoot?relocation.newRoot:path.startsWith(relocation.oldRoot+'/')?relocation.newRoot+path.slice(relocation.oldRoot.length):path;
if(base!==relocation.newRoot||existsSync(relocation.oldRoot))throw Error('Archive root/old root mismatch');
let verified=0;
for(const[path,sha]of Object.entries(relocation.originalReportAndManifestBytes)){if(hash(map(path))!==sha)throw Error(`Historical bytes changed: ${path}`);verified++;}
for(const name of ['pre-implementation-gate.json','post-implementation-gate.json']){const report=json(`${base}/evidence/${name}`);if(report.gateStatus!=='PASS'||report.reviewerContext!=='fresh-read-only')throw Error(`Invalid historical review ${name}`);for(const[path,sha]of Object.entries(report.reviewedArtifacts)){if(hash(map(path))!==sha)throw Error(`Relocated reviewed artifact changed: ${path}`);verified++;}}
for(const[path,sha]of Object.entries(json(`${base}/evidence/post-manifest.json`).reviewedArtifacts)){if(hash(map(path))!==sha)throw Error(`POST manifest input changed: ${path}`);verified++;}
for(const name of ['post-r1-failed-inputs-manifest.json','post-r2-failed-inputs-manifest.json','post-r3-failed-inputs-manifest.json','post-r4-failed-inputs-manifest.json','post-r5-failed-inputs-manifest.json','post-r6-failed-inputs-manifest.json'])for(const item of Object.values(json(`${base}/evidence/${name}`))){if(hash(map(item.snapshot))!==item.sha256)throw Error(`Failed-review snapshot changed: ${item.snapshot}`);verified++;}
const frozen=json(`${base}/evidence/frozen-implementation.json`);for(const[path,sha]of Object.entries(frozen.fingerprints)){if(hash(path)!==sha)throw Error(`Implementation drift: ${path}`);verified++;}
const inherited=json(`${base}/evidence/handoff-v2/inherited-dirty-inventory.json`),control=read('docs/phase-control/CURRENT_PHASE.md'),scope=control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].split(/\r?\n/).filter(line=>line.startsWith('- ')).map(line=>line.slice(2));
const own=path=>scope.some(entry=>entry.endsWith('/**')?path.startsWith(entry.slice(0,-3)+'/'):path===entry)||['docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','docs/ARCHITECTURE.md','openspec/specs/editor-ui/spec.md','openspec/specs/import-export/spec.md'].includes(path)||path.startsWith(relocation.oldRoot+'/');
let inheritedUntouched=0;for(const entry of inherited.entries){if(own(entry.path))continue;if(existsSync(entry.path)!==entry.exists||entry.exists&&hash(entry.path)!==entry.sha256)throw Error(`Inherited change: ${entry.path}`);inheritedUntouched++;}
const tasks=read(`${base}/tasks.md`),markers=[...tasks.matchAll(/^- \[([ xX])\]/gm)];if(markers.length!==33||markers.some(match=>match[1].toLowerCase()!=='x'))throw Error('Tasks not33/33');
const originalTasks=read(`${base}/evidence/tasks-before-archive.md`);if(originalTasks.replace(/^- \[ \] (10\.3 .+)$/m,'- [x] $1')!==tasks)throw Error('Unexpected archive task edits');
for(const item of json(`${base}/evidence/spec-sync-preview/manifest.json`).capabilities){if(hash(item.main)!==item.mergedSHA256)throw Error(`Main spec drift ${item.main}`);verified++;}
for(const[key,value]of Object.entries({ACTIVE_CHANGE:`archive/2026-11-13-add-rich-block-tables-stage-1`,PHASE_STATUS:'HANDOFF_REQUIRED',NEXT_PHASE_ALLOWED:'false',ARCHIVE_ALLOWED:'false',BASE_COMMIT:inherited.baseCommit})){if(!control.includes(`${key}: ${value}\n`)&&!control.includes(`${key}: ${value}\r\n`))throw Error(`Control mismatch ${key}`);}
if(!read('tests/unit/rich-tables.test.ts').startsWith(read(`${base}/evidence/handoff-v2/pre-snapshots/tests/unit/rich-tables.test.ts`)))throw Error('Original tests lost');
const result={result:'PASS',verifiedFingerprints:verified,implementationFiles:Object.keys(frozen.fingerprints).length,inheritedUntouched,tasks:'33/33',historicalReviewBytesPreserved:true,oldRootAbsent:true,nextPhaseAllowed:false};
if(!process.argv.includes('--read-only'))writeFileSync(`${base}/evidence/archive-integrity.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
