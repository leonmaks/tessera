import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import fc from 'fast-check';
const api=await import(pathToFileURL(resolve('scripts/verify.mjs')).href);
const probe=(command:string)=>command==='where.exe'?{status:0,stdout:'G:\\Tools\\Git\\cmd\\git.exe\r\n'}:{status:command==='G:\\Tools\\Git\\usr\\bin\\sh.exe'?0:1};
it('discovers executable Git shell on another drive and changes only child environment',()=>{
 const original={Path:'C:\\Windows',SECRET_MARKER:'preserved',VITEST_MAX_WORKERS:'16'};
 const result=api.prepareVerifyEnvironment(original,'win32',probe);
 expect(result.env).toEqual({...original,Path:'C:\\Windows;G:\\Tools\\Git\\usr\\bin',VITEST_MAX_WORKERS:'1'});
 expect(result.shell).toBe('G:\\Tools\\Git\\usr\\bin\\sh.exe');expect(original.VITEST_MAX_WORKERS).toBe('16');expect(original.Path).toBe('C:\\Windows');
});
it('keeps a working PATH shell and fails explicitly if none works',()=>{
 expect(api.prepareVerifyEnvironment({PATH:'/usr/bin'},'linux',()=>({status:0})).env.PATH).toBe('/usr/bin');
 expect(()=>api.prepareVerifyEnvironment({},'win32',()=>({status:1}))).toThrow(/POSIX shell/);
});
it('runs every unchanged verification stage once without shell interpolation or test filtering',()=>{
 const calls:{args:string[];options:Record<string,unknown>}[]=[];
 const status=api.runVerification({env:{PATH:'/bin'},platform:'linux',probe:()=>({status:0}),spawn:(_exe:string,args:string[],options:Record<string,unknown>)=>{calls.push({args,options});return{status:0};}});
 expect(status).toBe(0);expect(calls.map(c=>c.args)).toEqual([['scripts/check-boundaries.mjs'],['scripts/check-specs.mjs'],['scripts/phase-quality-gate.mjs','--audit'],['node_modules/typescript/bin/tsc','-p','tsconfig.json','--noEmit'],['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run']]);
 expect(calls.every(c=>c.options.shell===false&&c.options.stdio==='inherit')).toBe(true);
});
it('propagates a failing stage and never starts later stages or retries',()=>{
 let calls=0;expect(api.runVerification({env:{PATH:'/bin'},platform:'linux',probe:()=>({status:0}),spawn:()=>({status:++calls===2?23:0})})).toBe(23);expect(calls).toBe(2);
 expect(api.runVerification({env:{PATH:'/bin'},platform:'linux',probe:()=>({status:0}),spawn:()=>({status:null,error:new Error('spawn failure')})})).toBe(1);
});
it('preserves arbitrary unrelated caller values and leaves the caller environment immutable',()=>{
 fc.assert(fc.property(fc.string(),value=>{const env={PATH:'/bin',EXTRA:value};const result=api.prepareVerifyEnvironment(env,'linux',()=>({status:0}));expect(result.env.EXTRA).toBe(value);expect(env).toEqual({PATH:'/bin',EXTRA:value});expect(result.env.VITEST_MAX_WORKERS).toBe('1');}));
});
