import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {readdir,lstat} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const root='openspec/changes/fix-cem07-coordinate-timeout',e=root+'/evidence';
assert(!existsSync(e+'/inherited-baseline.json'));
function git(args){const r=spawnSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024});assert.equal(r.status,0,String(r.error||r.stderr));return r.stdout;}
const head=git(['rev-parse','HEAD']).trim();assert.equal(head,'14bb4077f89d4c43be28e6ad2ed57914a8799fed');
const files=new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)).filter(p=>!p.startsWith(root+'/')));
// Enumerate archived evidence too: Git on Windows historically omitted a few long paths.
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=dir+'/'+entry.name;const stat=await lstat(file);assert(!stat.isSymbolicLink(),file);if(entry.isDirectory())await walk(file);else if(stat.isFile())files.add(file);}}
await walk('openspec/changes/archive/2026-11-14-compact-block-editor-menu');
const entries=[...files].sort(),baseline={};let cursor=0,done=0;
await Promise.all(Array.from({length:8},async()=>{while(cursor<entries.length){const file=entries[cursor++];if(!existsSync(file)){baseline[file]=null;continue;}const digest=createHash('sha256');for await(const bytes of createReadStream(file))digest.update(bytes);baseline[file]=digest.digest('hex');if(++done%10000===0)console.log('Baseline '+done+'/'+entries.length);}}));
writeFileSync(e+'/inherited-baseline.json',JSON.stringify(baseline,null,2)+'\n');
writeFileSync(e+'/control-before.md',readFileSync('docs/phase-control/CURRENT_PHASE.md'));
writeFileSync(e+'/cem07-before.ts',readFileSync('tests/unit/table-view-coordinate-options.test.ts'));
writeFileSync(e+'/driver-before.ts',readFileSync('tests/support/project-journal-ui.ts'));
writeFileSync(e+'/menu-driver-before.ts',readFileSync('tests/support/editor-menu.ts'));
writeFileSync(e+'/baseline-receipt.json',JSON.stringify({status:'PASS',capturedAt:new Date().toISOString(),head,entries:entries.length,sha256:createHash('sha256').update(readFileSync(e+'/inherited-baseline.json')).digest('hex'),previousArchivePreserved:true,nextPhaseAllowed:false},null,2)+'\n');
console.log('Baseline captured: '+entries.length+' entries');
