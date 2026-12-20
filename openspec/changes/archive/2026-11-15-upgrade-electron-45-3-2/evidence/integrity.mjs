import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir='openspec/changes/upgrade-electron-45-3-2';
const owned=['package.json','pnpm-lock.yaml','scripts/package-desktop.mjs','tests/unit/electron-version.test.ts','tests/bdd/features/electron-upgrade.feature','tests/bdd/steps/electron-upgrade.steps.ts','docs/phase-control/CURRENT_PHASE.md'];
const git=(...args)=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:64*1024*1024});
const hash=p=>existsSync(p)?createHash('sha256').update(readFileSync(p)).digest('hex'):null;
const changed=()=>[...new Set([...git('diff','--name-only','-z','HEAD').split('\0'),...git('ls-files','--others','--exclude-standard','-z').split('\0')])].filter(p=>p&&!p.startsWith(dir+'/'));
const file=dir+'/evidence/inherited.json';
if(process.argv.includes('--capture')){
 const files=Object.fromEntries(changed().map(p=>[p,hash(p)]));
 writeFileSync(file,JSON.stringify({head:git('rev-parse','HEAD').trim(),files},null,2)+'\n');
 for(const p of ['package.json','pnpm-lock.yaml','scripts/package-desktop.mjs','docs/phase-control/CURRENT_PHASE.md'])copyFileSync(p,dir+'/evidence/before-'+p.split('/').at(-1));
 console.log('Captured',Object.keys(files).length,'inherited paths');
}else{
 const baseline=JSON.parse(readFileSync(file,'utf8'));const errors=[];
 if(git('rev-parse','HEAD').trim()!==baseline.head)errors.push('HEAD changed');
 for(const [p,h]of Object.entries(baseline.files))if(!owned.includes(p)&&hash(p)!==h)errors.push('Inherited change: '+p);
 for(const p of changed())if(!(p in baseline.files)&&!owned.includes(p))errors.push('Unexpected new path: '+p);
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('Inherited integrity PASS',Object.keys(baseline.files).length);
}
