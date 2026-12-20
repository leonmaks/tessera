// Diagnostic controlled baseline experiment, never a production repair or assertion change.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const dir='openspec/changes/compact-block-editor-menu/evidence',files=['apps/web/src/main.tsx','apps/web/src/style.css','packages/editor-ui/src/rich-table-controls.tsx','packages/editor-ui/src/index.ts'];
const current=new Map(files.map(path=>[path,readFileSync(path)])),hash=buffer=>createHash('sha256').update(buffer).digest('hex');
mkdirSync(dir+'/diagnostic-current',{recursive:true});
for(const [path,buffer]of current)writeFileSync(dir+'/diagnostic-current/'+path.replaceAll('/','__'),buffer);
let run;
try{
 for(const path of files)writeFileSync(path,readFileSync(dir+'/baseline/'+path));
 run=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/rich-block-tables.spec.ts','--grep','performance fixed','--retries=0','--timeout=60000','--output',dir+'/performance-baseline-artifacts'],{encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:8*1024*1024});
 writeFileSync(dir+'/performance-baseline.log',(run.stdout??'')+(run.stderr??''));
}finally{
 for(const [path,buffer]of current)writeFileSync(path,buffer);
 writeFileSync(dir+'/baseline-experiment.json',JSON.stringify({purpose:'Root-cause comparison only; original budgets unchanged',exitCode:run?.status,restored:Object.fromEntries(files.map(path=>[path,{before:hash(current.get(path)),after:hash(readFileSync(path))}]))},null,2)+'\n');
}
console.log(JSON.stringify({exitCode:run?.status,restored:true}));
