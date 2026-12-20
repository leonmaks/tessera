import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root='openspec/changes/fix-cem01-navigation-startup',e=root+'/evidence';
const baseline=JSON.parse(readFileSync(e+'/inherited-baseline.json','utf8'));
const receipt=JSON.parse(readFileSync(e+'/baseline-receipt.json','utf8'));
const hash=async file=>{const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');};
assert.equal(await hash(e+'/inherited-baseline.json'),receipt.baselineSHA256);
const entries=Object.entries(baseline);let cursor=0;const drift=[];
await Promise.all(Array.from({length:8},async()=>{while(cursor<entries.length){const[file,expected]=entries[cursor++];const actual=existsSync(file)?await hash(file):null;if(actual!==expected)drift.push({file,expected,actual});}}));
function git(args){const r=spawnSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',maxBuffer:64*1024*1024,timeout:120000});assert.equal(r.status,0,r.stderr);return r.stdout;}
const head=git(['rev-parse','HEAD']).trim();assert.equal(head,receipt.head);
const changed=new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)));
const outside=[...changed].filter(f=>!Object.hasOwn(baseline,f)&&!f.startsWith(root+'/'));
const sources=[['tests/e2e/global-setup.ts','global-setup-before.ts'],['tests/e2e/compact-editor-menu.spec.ts','cem01-before.ts'],['tests/support/project-journal-ui.ts','driver-before.ts'],['vite.config.ts','vite-config-before.ts'],['playwright.config.ts','playwright-config-before.ts'],['scripts/editor-host.ts','editor-host-before.ts'],['docs/phase-control/CURRENT_PHASE.md','control-before.md']];
for(const[file,snapshot]of sources)assert.equal(await hash(file),await hash(e+'/'+snapshot),file);
const result={status:drift.length||outside.length?'FAIL':'PASS',at:new Date().toISOString(),head,inheritedEntries:entries.length,drift,outside,sourceSnapshotsUnchanged:sources.length,sourceEdits:0,controlUnchanged:true,nextPhaseAllowed:false,acceptance:false};
const output=e+'/before-first-navigation-v4/inherited-integrity.json';assert(!existsSync(output));writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));assert.equal(result.status,'PASS');
