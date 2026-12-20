import{spawnSync}from'node:child_process';import{readFileSync,writeFileSync,openSync,closeSync,existsSync,mkdirSync,readdirSync,cpSync}from'node:fs';import{createHash}from'node:crypto';
import{prepareVerifyEnvironment}from'../../../../scripts/verify.mjs';
const ev='openspec/changes/relocate-rich-table-view-controls/evidence',run=process.argv[2];if(!run||!/^r\d+$/.test(run))throw Error('Explicit unique run id required');
const base=ev+'/acceptance-'+run;if(existsSync(base))throw Error('Never overwrite a prior acceptance run');mkdirSync(base);
const scope=JSON.parse(readFileSync(ev+'/scope-session-proposal.json','utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),files=[...scope.scope,'docs/source-map.md','openspec/changes/relocate-rich-table-view-controls/design.md','openspec/changes/relocate-rich-table-view-controls/specs/editor-ui/spec.md','openspec/changes/relocate-rich-table-view-controls/acceptance.md'];
const freeze=Object.fromEntries(files.map(p=>[p,hash(p)]));writeFileSync(base+'/freeze.json',JSON.stringify(freeze,null,2)+'\n');
for(const p of files){const destination=base+'/source-snapshots/'+p;mkdirSync(destination.slice(0,destination.lastIndexOf('/')),{recursive:true});cpSync(p,destination,{errorOnExist:true});}
const prepared=prepareVerifyEnvironment(process.env,process.platform,(command,args)=>spawnSync(command,args,{encoding:'utf8',windowsHide:true}));
const pw='./node_modules/@playwright/test/cli.js',shim=['--require','./scripts/windows-user-info-shim.cjs'],vitest='./node_modules/vitest/vitest.mjs',jobs=[];
const ui=(name,paths,extra=[],desktop=false)=>jobs.push({name,args:[...shim,pw,'test',...(desktop?['--config','playwright.electron.config.ts']:[]),...paths,...extra,'--workers=1','--retries=0','--max-failures=1','--reporter=json',`--output=${base}/${name}-artifacts`],pw:true});
jobs.push({name:'focused',args:[...shim,vitest,'run','tests/contracts/rich-table-view-overlay.test.ts','tests/unit/automatic-save-conflict.test.ts','tests/unit/rts216-identity-restoration.test.ts','tests/unit/table-view-coordinate-options.test.ts','tests/unit/rich-table-view-placement.test.ts','tests/property/rich-table-view-placement.test.ts','--maxWorkers=1','--bail=1','--reporter=json',`--outputFile=${base}/focused.json`]});
ui('retained-views',['tests/e2e/rich-block-table-views.spec.ts'],['--grep-invert','performance']);
ui('overlay',['tests/e2e/rich-table-view-overlay.spec.ts']);
ui('retained-tables',['tests/e2e/rich-block-tables.spec.ts'],['--grep-invert','performance']);
ui('retained-editor',['tests/e2e/editor-menu.spec.ts','tests/e2e/rich-typography.spec.ts','tests/e2e/rich-editor-section.spec.ts','tests/e2e/block-structure-keys.spec.ts']);
jobs.push({name:'desktop-build',args:['scripts/build-desktop.mjs']});
ui('desktop',['tests/desktop/rich-table-view-overlay.spec.ts','tests/desktop/rich-block-table-views.spec.ts','tests/desktop/rich-block-tables.spec.ts'],[],true);
ui('performance-sort',['tests/e2e/rich-block-table-views.spec.ts'],['--grep','performance.fixed.100x50','--trace=off']);
ui('performance-view',['tests/e2e/rich-block-table-views.spec.ts'],['--grep','performance.fixed.100x20','--trace=off']);
ui('performance-tables',['tests/e2e/rich-block-tables.spec.ts'],['--grep','performance','--trace=off']);
for(const tag of ['table-view-overlay','rich-tables-stage-1','rich-tables-stage-2'])jobs.push({name:'bdd-'+tag,args:[...shim,'--import','tsx','./node_modules/@cucumber/cucumber/bin/cucumber.js','--config','cucumber.mjs','--fail-fast','--tags','@'+tag,'--format','json:'+base+'/bdd-'+tag+'.json'],bdd:true});
jobs.push({name:'verify',args:['scripts/verify.mjs']},{name:'parity',args:[...shim,vitest,'run','tests/parity','--maxWorkers=1','--bail=1','--reporter=json',`--outputFile=${base}/parity.json`]});
const ledger=[];for(const job of jobs){for(const[p,sha]of Object.entries(freeze))if(hash(p)!==sha)throw Error('Acceptance freeze changed: '+p);const before=new Set(existsSync('.tmp')?readdirSync('.tmp'):[]),log=base+'/'+job.name+'.txt',fd=openSync(log,'wx'),started=new Date().toISOString();console.log('START '+job.name);const result=spawnSync(process.execPath,job.args,{env:{...prepared.env,VITEST_MAX_WORKERS:'1',GIT_CONFIG_COUNT:'2',GIT_CONFIG_KEY_0:'core.longpaths',GIT_CONFIG_VALUE_0:'true',GIT_CONFIG_KEY_1:'core.fsmonitor',GIT_CONFIG_VALUE_1:'false',...(job.pw?{PLAYWRIGHT_JSON_OUTPUT_FILE:base+'/'+job.name+'.json'}:{})},stdio:['ignore',fd,fd],windowsHide:true});closeSync(fd);
 if(job.bdd)for(const name of readdirSync('.tmp'))if(!before.has(name)&&/^(table-overlay-bdd-|rich-block-tables-stage-[12]-bdd-)/.test(name))cpSync('.tmp/'+name,base+'/'+job.name+'-children/'+name,{recursive:true,errorOnExist:true});
 const item={name:job.name,command:[process.execPath,...job.args],started,ended:new Date().toISOString(),exitCode:result.status,error:result.error?.message,log,logSHA256:hash(log)};ledger.push(item);writeFileSync(base+'/ledger.json',JSON.stringify(ledger,null,2)+'\n');console.log('END '+job.name+' '+result.status);if(result.status!==0){process.exitCode=1;break;}
 if(job.pw){const report=JSON.parse(readFileSync(base+'/'+job.name+'.json','utf8'));if(!report.stats.expected||['unexpected','skipped','flaky'].some(key=>report.stats[key]!==0))throw Error('Not clean acceptance: '+job.name);}
}
