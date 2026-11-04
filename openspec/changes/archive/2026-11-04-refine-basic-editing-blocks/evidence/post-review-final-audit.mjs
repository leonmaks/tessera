import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const active='openspec/changes/refine-basic-editing-blocks', evidence=`${active}/evidence`;
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const read=path=>readFileSync(path,'utf8');
const manifest=JSON.parse(read(`${evidence}/preserved-dependencies.json`));
const exception=JSON.parse(read(`${evidence}/scope-exception-r1.json`));
const start=JSON.parse(read(`${evidence}/post-review-candidate-start.json`));
const candidate=['apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/basic-block-presentation.ts','apps/web/src/basic-block-view.tsx','tests/unit/basic-block-presentation.test.ts','tests/unit/basic-block-view.test.tsx','tests/e2e/basic-journal-blocks.spec.ts','tests/bdd/features/basic-journal-blocks.feature','tests/bdd/steps/basic-journal-blocks.steps.ts'];
const env={...process.env,GIT_CONFIG_COUNT:'2',GIT_CONFIG_KEY_0:'core.fsmonitor',GIT_CONFIG_VALUE_0:'false',GIT_CONFIG_KEY_1:'core.longpaths',GIT_CONFIG_VALUE_1:'true'};
const git=args=>execFileSync('git',args,{encoding:'utf8',env,maxBuffer:32*1024*1024});
const preservedFailures=Object.entries(manifest.files).filter(([path,expected])=>path!==exception.path&&(!existsSync(path)||hash(path)!==expected)).map(([path])=>path);
const reportFailures=[];
for(const name of ['pre-implementation-gate-original.json','pre-implementation-gate.json','r1-pre-implementation-gate.json']) {
  const report=JSON.parse(read(`${evidence}/${name}`));
  for(const [path,expected]of Object.entries(report.reviewedArtifacts))if(!existsSync(path)||hash(path)!==expected)reportFailures.push(`${name}: ${path}`);
}
const originalPrePreserved=hash(`${evidence}/pre-implementation-gate-original.json`)===hash(`${evidence}/post-review-original-pre-implementation-gate.json`);
const activePreIsR1=hash(`${evidence}/pre-implementation-gate.json`)===hash(`${evidence}/r1-pre-implementation-gate.json`);
const originalTestBound=exception.path==='tests/e2e/day-page-layout.spec.ts'&&exception.originalSha256===manifest.files[exception.path]&&hash(exception.snapshot)===exception.originalSha256;
const old=read(exception.snapshot), current=read(exception.path);
const firstTest="test('страница дня: паддинги",oldThird="test('страница дня: bullet",newThird="test('обычная страница: bullet";
const firstTwoExact=old.slice(old.indexOf(firstTest),old.indexOf(oldThird))===current.slice(current.indexOf(firstTest),current.indexOf(newThird));
const lf=text=>text.replaceAll('\r\n','\n');
const originalTail=lf(old.slice(old.indexOf(oldThird)));
const adaptedTail=lf(current.slice(current.indexOf(newThird)))
  .replaceAll("test('обычная страница:","test('страница дня:")
  .replaceAll('  const pageUuid = await seedOrdinaryWithParentAndChild(request);\n  await page.goto(`/pages/${pageUuid}`);','  await seedDayWithParentAndChild(request);\n  await page.goto(`/journal/${ISO}`);');
const gutterBodiesExactAfterOnlyAuthorizedSubstitutions=originalTail===adaptedTail;
const candidateChanges=candidate.filter(path=>hash(path)!==start.files[path]);
const planChanges=['proposal.md','design.md','specs/editor-ui/spec.md'].filter(path=>hash(`${active}/${path}`)!==hash(`${evidence}/r1-pre-review-snapshots/${active}/${path}`));
const canonicalUnchanged=hash('openspec/specs/editor-ui/spec.md')===hash(`${evidence}/baseline/openspec/specs/editor-ui/spec.md`);
const inventory=[...new Set([...git(['ls-files','-z']).split('\0'),...git(['ls-files','--others','--exclude-standard','-z']).split('\0')].filter(Boolean))];
const mutable=new Set([...candidate,exception.path,'docs/phase-control/CURRENT_PHASE.md','openspec/specs/editor-ui/spec.md']);
const uncovered=inventory.filter(path=>!path.startsWith(`${active}/`)&&!mutable.has(path)&&!(path in manifest.files));
const reference=JSON.parse(read(`${evidence}/reference.json`));
const result={checkedAt:new Date().toISOString(),reviewSession:'/root/basic_blocks_post',manifestFiles:Object.keys(manifest.files).length,unchangedRequired:Object.keys(manifest.files).length-1,preservedFailures,reportFailures,originalPrePreserved,activePreIsR1,originalTestBound,firstTwoExact,gutterBodiesExactAfterOnlyAuthorizedSubstitutions,authorizedChangedExistingTest:exception.path,originalTestHash:exception.originalSha256,currentTestHash:hash(exception.path),candidateChanges,planChanges,canonicalUnchanged,uncovered,baseResolved:git(['rev-parse',`${manifest.baseCommit}^{commit}`]).trim(),upstreamPin:JSON.parse(read('upstream/baseline.json')).commit,referenceCopyMatches:hash(`${evidence}/unit-card.html`)===reference.sha256,referenceOriginalMatches:existsSync(reference.source)?hash(reference.source)===reference.sha256:null};
result.status=preservedFailures.length||reportFailures.length||!originalPrePreserved||!activePreIsR1||!originalTestBound||!firstTwoExact||!gutterBodiesExactAfterOnlyAuthorizedSubstitutions||candidateChanges.length||planChanges.length||!canonicalUnchanged||uncovered.length||result.baseResolved!==manifest.baseCommit||result.upstreamPin!=='be800f171172c259d4dd942346e4d247a0783738'||!result.referenceCopyMatches||result.manifestFiles!==8168||exception.otherFilesMustRemainExact!==8167?'FAIL':'PASS';
console.log(JSON.stringify(result,null,2));
process.exitCode=result.status==='PASS'?0:1;
