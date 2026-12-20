import {spawnSync} from 'node:child_process';
import {win32,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export function prepareVerifyEnvironment(original,platform,probe){
  const env={...original,VITEST_MAX_WORKERS:'1'};
  const key=Object.keys(original).find(k=>k.toLowerCase()==='path')??'PATH';
  const works=command=>probe(command,['-c','exit 0']).status===0;
  if(works('sh'))return{env,shell:'sh'};
  if(platform==='win32'){
    const found=probe('where.exe',['git.exe']);
    const lines=found.status===0&&typeof found.stdout==='string'?found.stdout.split(/\r?\n/):[];
    for(const git of lines.map(s=>s.trim()).filter(s=>win32.isAbsolute(s))){
      const shell=win32.join(win32.dirname(win32.dirname(git)),'usr','bin','sh.exe');
      if(works(shell)){
        env[key]=original[key]?original[key]+';'+win32.dirname(shell):win32.dirname(shell);
        return{env,shell};
      }
    }
  }
  throw new Error('No usable POSIX shell: install Git with usr/bin/sh.exe or provide sh on PATH. Verification has not passed.');
}
export function runVerification({env=process.env,platform=process.platform,spawn=spawnSync,probe}={}){
  const check=probe??((command,args)=>spawnSync(command,args,{env,encoding:'utf8',windowsHide:true,timeout:10000}));
  const prepared=prepareVerifyEnvironment(env,platform,check);
  console.log('verify: one isolated test worker; POSIX shell '+prepared.shell);
  const stages=[['scripts/check-boundaries.mjs'],['scripts/check-specs.mjs'],['scripts/phase-quality-gate.mjs','--audit'],['node_modules/typescript/bin/tsc','-p','tsconfig.json','--noEmit'],['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run']];
  for(const args of stages){
    const result=spawn(process.execPath,args,{cwd:resolve(dirname(fileURLToPath(import.meta.url)),'..'),env:prepared.env,stdio:'inherit',shell:false,windowsHide:true});
    if(result.error){console.error(result.error.message);return 1;}
    if(result.status!==0)return Number.isInteger(result.status)&&result.status>0?result.status:1;
  }
  return 0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.exitCode=runVerification();}catch(error){console.error(error instanceof Error?error.message:String(error));process.exitCode=1;}
}
