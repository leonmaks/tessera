import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const e='openspec/changes/grow-journal-blocks-during-input/evidence/modes-v2';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const read=p=>readFileSync(p,'utf8');
const pre=JSON.parse(read(e+'/pre-implementation-gate.json'));
const preserved=JSON.parse(read(e+'/preserved.json')).files;
const mismatches=entries=>Object.entries(entries).filter(([p,h])=>!existsSync(p)||hash(p)!==h).map(([p])=>p);
const preservationDrift=mismatches(preserved),preDrift=mismatches(pre.reviewedArtifacts);
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(d+'/'+x.name):[d+'/'+x.name]);
const baseline=walk(e+'/baseline').map(p=>({file:p.slice((e+'/baseline/').length),changed:hash(p)!==hash(p.slice((e+'/baseline/').length))}));
const head=execFileSync('git',['-c','core.fsmonitor=false','rev-parse','HEAD'],{encoding:'utf8'}).trim();
const required={
 'machine-pre.log':/GATE_STATUS: PASS/,
 'red-unit.log':/8 failed \| 5 passed/,
 'red-browser.log':/Expected:\s*> 58[\s\S]*Received:\s+38/,
 'focused-unit.log':/13 passed/,
 'focused-bdd.log':/4 scenarios \(4 passed\)/,
 'legacy-mode-bdd.log':/1 scenario \(1 passed\)/,
 'browser-legacy.log':/15 passed/,
 'browser-automatic.log':/2 passed/,
 'browser-fixed.log':/2 passed/,
 'browser-disclosure.log':/1 passed/,
 'verify.log':/631 passed/,
 'parity.log':/41 passed/,
 'regressions.log':/29 passed/,
 'openspec-all.log':/37 passed, 0 failed/,
 'post-safe-audit.log':/GATE_STATUS: PASS/,
 'post-strict.log':/is valid/,
 'build.log':/built in/,
};
const missingLogEvidence=Object.entries(required).filter(([p,re])=>!re.test(read(e+'/'+p))).map(([p])=>p);
const before=read(e+'/live-before.json'),after=read(e+'/live-after.json');
const cssBefore=read(e+'/baseline/apps/web/src/style.css').replaceAll('\r\n','\n');
const cssAfter=read('apps/web/src/style.css').replaceAll('\r\n','\n');
const added=cssAfter.split('\n').filter(line=>!cssBefore.split('\n').includes(line));
const cssOnlyThreeIndicatorRules=added.length===3&&added.every(line=>line.startsWith('.basic-block-view[data-basic-height-mode=fixed]')&&line.includes('::before'));
const approvedSources=['apps/web/src/basic-block-presentation.ts','apps/web/src/basic-block-view.tsx','apps/web/src/style.css'];
const changedSources=baseline.filter(x=>x.file.startsWith('apps/')&&x.changed).map(x=>x.file).sort();
const report={status:preservationDrift.length||preDrift.length||missingLogEvidence.length||baseline.length!==8||JSON.stringify(changedSources)!==JSON.stringify(approvedSources.sort())||!cssOnlyThreeIndicatorRules||before!==after||head!=='d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51'?'FAIL':'PASS',preservedCount:Object.keys(preserved).length,preservationDrift,preFingerprints:Object.keys(pre.reviewedArtifacts).length,preDrift,baseline,head,requiredLogs:Object.keys(required),missingLogEvidence,cssOnlyThreeIndicatorRules,liveMetadataIdentical:before===after};
writeFileSync(e+'/post-review-integrity.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));if(report.status!=='PASS')process.exitCode=1;
