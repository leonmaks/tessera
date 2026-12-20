import {afterAll, beforeAll, expect, it} from 'vitest';
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, chmodSync} from 'node:fs';
import {delimiter, join, resolve, sep} from 'node:path';
import {z} from 'zod';

const fixture = z.strictObject({arguments:z.array(z.string()), poisonPackageManagerExit:z.literal(91), nativeFailureExit:z.literal(23)})
  .parse(JSON.parse(readFileSync('tests/fixtures/parity/native-oracle-launch.json','utf8')));
const runner=resolve('scripts/run-pinned-upstream.mjs'), temporary=resolve('.tmp');
let owned:string, checkout:string, work:string, bins:string, marker:string, shim:string, commit:string;
beforeAll(()=>{
  mkdirSync(temporary,{recursive:true});owned=mkdtempSync(join(temporary,'native-oracle-launch-'));
  work=join(owned,'work');checkout=join(owned,'checkout');bins=join(owned,'poison');marker=join(owned,'package-manager-used');
  for(const dir of [work,checkout,bins])mkdirSync(dir,{recursive:true});
  execFileSync('git',['init','--quiet'],{cwd:checkout,windowsHide:true});
  execFileSync('git',['-c','user.name=fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','commit','--allow-empty','-qm','fixture'],{cwd:checkout,windowsHide:true});
  commit=execFileSync('git',['rev-parse','HEAD'],{cwd:checkout,encoding:'utf8',windowsHide:true}).trim();
  mkdirSync(join(work,'upstream'));writePin(commit);
  const local=join(checkout,'deps/outliner/node_modules/.bin'),pkg=join(checkout,'deps/outliner/node_modules/@logseq/nbb-logseq');
  mkdirSync(local,{recursive:true});mkdirSync(pkg,{recursive:true});
  writeFileSync(join(pkg,'cli.cjs'),'process.stdout.write(JSON.stringify({argv:process.argv.slice(2),cwd:process.cwd()}));process.exitCode=Number(process.env.NOR_FIXTURE_EXIT??0);');
  if(process.platform==='win32'){
    writeFileSync(join(bins,'pnpm.cmd'),`@echo off\r\n@echo invoked>"${marker}"\r\n@exit /b ${fixture.poisonPackageManagerExit}\r\n`);
    shim=join(local,'nbb-logseq.cmd');writeFileSync(shim,`@"${process.execPath}" "%~dp0\\..\\@logseq\\nbb-logseq\\cli.cjs" %*\r\n`);
  }else{
    writeFileSync(join(bins,'pnpm'),`#!/bin/sh\nprintf invoked > '${marker}'\nexit ${fixture.poisonPackageManagerExit}\n`);chmodSync(join(bins,'pnpm'),0o755);
    shim=join(local,'nbb-logseq');writeFileSync(shim,`#!/bin/sh\nexec '${process.execPath}' '${join(pkg,'cli.cjs')}' "$@"\n`);chmodSync(shim,0o755);
  }
});
afterAll(()=>{if(owned){const target=resolve(owned);if(!target.startsWith(temporary+sep)||target===temporary)throw Error('Unsafe fixture cleanup');rmSync(target,{recursive:true,force:true});}});
function writePin(value:string){writeFileSync(join(work,'upstream/baseline.json'),JSON.stringify({status:'PINNED',commit:value}));}
function run(extra:NodeJS.ProcessEnv={},command=['pnpm','--dir','deps/outliner','exec','nbb-logseq',...fixture.arguments]){
  if(existsSync(marker))rmSync(marker);
  return spawnSync(process.execPath,[runner,'--',...command],{cwd:work,encoding:'utf8',windowsHide:true,timeout:10000,
    env:{...process.env,TESSERA_UPSTREAM_CHECKOUT:checkout,PATH:bins+delimiter+(process.env.PATH??''),...extra}});
}
it('NOR01 installed native oracle shim preserves argv and cwd without starting a package manager',()=>{
  const actual=run();expect(actual.error).toBeUndefined();expect(actual.status,actual.stderr).toBe(0);
  const output=z.strictObject({argv:z.array(z.string()),cwd:z.string()}).parse(JSON.parse(actual.stdout));
  expect(output).toEqual({argv:fixture.arguments,cwd:join(checkout,'deps/outliner')});expect(existsSync(marker)).toBe(false);
});
it('NOR02 native oracle nonzero exit propagates unchanged',()=>{const actual=run({NOR_FIXTURE_EXIT:String(fixture.nativeFailureExit)});expect(actual.status).toBe(fixture.nativeFailureExit);expect(existsSync(marker)).toBe(false);});
it('NOR03 mismatched pin prevents all native execution',()=>{
  writePin('0'.repeat(40));try{const actual=run();expect(actual.status).toBe(1);expect(actual.stderr).toContain('UPSTREAM_CHECKOUT_MISMATCH');expect(existsSync(marker)).toBe(false);}finally{writePin(commit);}
});
it('NOR04 missing installed oracle shim fails closed without package-manager fallback',()=>{
  const original=readFileSync(shim);rmSync(shim);try{const actual=run();expect(actual.status).toBe(1);expect(actual.stderr).toContain('PINNED_NATIVE_ORACLE_SHIM_MISSING');expect(existsSync(marker)).toBe(false);}finally{writeFileSync(shim,original);if(process.platform!=='win32')chmodSync(shim,0o755);}
});
it('NOR05 generic pinned commands retain their existing runner behavior',()=>{const actual=run({},[process.execPath,'-e','process.stdout.write("generic")']);expect(actual.status).toBe(0);expect(actual.stdout).toBe('generic');});
