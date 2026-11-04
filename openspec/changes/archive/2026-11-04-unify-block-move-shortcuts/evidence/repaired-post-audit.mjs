import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const e='openspec/changes/unify-block-move-shortcuts/evidence';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const checks=[];const bindings={};
function check(name,ok,details){checks.push({name,status:ok?'PASS':'FAIL',details});}
function hashes(name,map){const mismatches=[];for(const [path,expected]of Object.entries(map)){try{const actual=sha(path);if(actual!==expected)mismatches.push({path,expected,actual});}catch(error){mismatches.push({path,error:String(error)});}}check(name,!mismatches.length,{count:Object.keys(map).length,mismatches});}
const repair=json(e+'/integrity-repair-manifest.json'),nav=json(e+'/navigation-extension-manifest.json'),overlay=json(e+'/overlay-manifest.json'),pre=json(e+'/pre-implementation-gate.json');
hashes('active fresh evidence PRE379',pre.reviewedArtifacts);
hashes('final source test freeze17',repair.frozenImplementation);
hashes('navigation read-only255',json(e+'/navigation-readonly-manifest.json'));
for(const [name,map]of [['repair14',repair.snapshots],['horizontal12',nav.frozen],['navigation8',nav.overlays],['original7',overlay.snapshots]])hashes(name,Object.fromEntries(Object.values(map).map(v=>[v.snapshot,v.sha256])));
const old='tests/unit/block-reorder-actions.test.ts',base=nav.overlays[old].snapshot,before="expect(resolveBlockShortcut(key('ArrowRight'))).toBeUndefined();",after="expect(resolveBlockShortcut(key('ArrowRight'))).toBe('indent');",original=readFileSync(base,'utf8');
check('exact previously authorized one-line change',original.split(before).length===2&&original.replace(before,after)===readFileSync(old,'utf8'),{baseline:sha(base),final:sha(old)});
function history(name,report,candidates,explicit={}){const resolved={},moved=[],failures=[];for(const [path,expected]of Object.entries(report.reviewedArtifacts)){let target=explicit[path]??path;if(sha(target)!==expected){const alternative=candidates[path]?.snapshot;if(alternative&&sha(alternative)===expected)target=alternative;else{failures.push({path,expected,actual:sha(target)});continue;}}resolved[target]=expected;if(target!==path)moved.push({path,snapshot:target,sha256:expected});}bindings[name]=resolved;check(name,!failures.length,{count:Object.keys(report.reviewedArtifacts).length,moved,failures});}
const oldPre=json(repair.snapshots[e+'/pre-implementation-gate.json'].snapshot),rejected=json(repair.snapshots[e+'/post-implementation-gate.json'].snapshot);
history('original PRE292',json(nav.frozen[e+'/pre-implementation-gate.json'].snapshot),nav.frozen,{[old]:base});
history('extended PRE329',oldPre,{}, {[old]:base});
history('preceding POST253',json('openspec/changes/add-block-reorder-actions/evidence/post-implementation-gate.json'),overlay.snapshots,{[old]:base});
check('historical rejected POST preserved',rejected.gateStatus==='FAIL'&&readFileSync(e+'/post-review.md','utf8').includes('STALE_PRE_FINGERPRINT'));
check('original authorization precedes implementation',oldPre.gateStatus==='PASS'&&oldPre.preconditions.some(x=>x.includes('undefined to indent'))&&readFileSync(e+'/phase-pre-navigation.log','utf8').includes('GATE_STATUS: PASS')&&nav.additionalMutableException.originalSha256===sha(base));
check('new evidence PRE and actual transition',pre.gateStatus==='PASS'&&pre.reviewerContext==='fresh-read-only'&&Object.keys(pre.reviewedArtifacts).length===379&&readFileSync(e+'/phase-pre-integrity-repair.log','utf8').includes('GATE_STATUS: PASS'));
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
check('verification state no progression',control.includes('PHASE_STATUS: VERIFICATION')&&control.includes('NEXT_PHASE_ALLOWED: false')&&control.includes('ARCHIVE_ALLOWED: false'));
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8'}).trim();
check('pinned base HEAD and upstream',git(['rev-parse','HEAD'])==='7f9417daae5af705e33eb17386fe169251679c41'&&json('upstream/baseline.json').commit==='be800f171172c259d4dd942346e4d247a0783738');
for(const [file,pattern]of [['verify-final.log',/Tests\s+694 passed/],['browser-final.log',/77 passed/],['parity-final.log',/Tests\s+42 passed/],['bdd-final.log',/1 scenario \(1 passed\)/],['bdd-navigation-final.log',/1 scenario \(1 passed\)/],['bdd-browser.log',/3 passed/],['bdd-navigation-browser.log',/5 passed/],['build-final.log',/built in/],['desktop-smoke.log',/DESKTOP_UNIFIED_SHORTCUTS: PASS/]])check('retained final acceptance '+file,pattern.test(readFileSync(e+'/'+file,'utf8')));
check('desktop smoke recorded PASS',json(e+'/desktop-smoke.json').status==='PASS'&&json(e+'/desktop-smoke.json').errors.length===0);
const result={reviewSession:'2026-10-19-/root/navigation_repaired_post',status:checks.every(x=>x.status==='PASS')?'PASS':'FAIL',checks,historicalBindings:bindings};
writeFileSync(e+'/repaired-post-integrity-checks.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,checks:checks.map(({name,status,details})=>({name,status,count:details?.count}))},null,2));
if(result.status!=='PASS')process.exitCode=1;
