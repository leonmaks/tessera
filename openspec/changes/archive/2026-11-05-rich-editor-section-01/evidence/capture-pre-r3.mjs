import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const base='openspec/changes/rich-editor-section-01',old=JSON.parse(readFileSync(`${base}/evidence/pre-r2-manifest.json`,'utf8'));
const files=[...Object.values(old.snapshots).map(v=>v.source),`${base}/evidence/process-repair-r3.md`,`${base}/evidence/pre-implementation-gate.json`,`${base}/evidence/verify-r1.log`,`${base}/evidence/bdd-r3.log`,`${base}/evidence/parity-full-r1.log`,'packages/editor-ui/src/rich-section-extension.ts','packages/editor-ui/src/rich-section-style.ts','tests/bdd/steps/rich-editor-section-01.steps.ts'];
const directory=`${base}/evidence/pre-r3-snapshots`;if(existsSync(directory))throw new Error('SNAPSHOT_ALREADY_EXISTS');
const snapshots={};for(const source of files){const bytes=readFileSync(source),destination=`${directory}/${source.replace(/^\.reference\//,'reference/')}${source.endsWith('.log')?'.txt':''}`;mkdirSync(dirname(destination),{recursive:true});writeFileSync(destination,bytes);snapshots[destination]={source,sha256:createHash('sha256').update(bytes).digest('hex')};}
writeFileSync(`${base}/evidence/pre-r3-manifest.json`,JSON.stringify({capturedAt:new Date().toISOString(),reason:'Fresh PRE process repair after generated-report scope gate failure; R2 authorized existing production work.',snapshots},null,2)+'\n');
console.log(`Captured ${files.length} PRE R3 inputs.`);
