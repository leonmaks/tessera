from pathlib import Path
import json,hashlib,shutil
b=Path('openspec/changes/add-rich-block-tables-stage-2/evidence');base=b.parent
def read(p):return Path(p).read_bytes().decode()
def write(p,s):Path(p).write_bytes(s.encode())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
path='tests/bdd/steps/rich-block-tables-stage-1.steps.ts';inventory=json.loads(read(b/'handoff/inherited-dirty-inventory.json'));entry=next(e for e in inventory['entries'] if e['path']==path);assert entry['exists'] and sha(path)==entry['sha256']
original=b/'bdd-harness-original-stage1.steps.ts.txt';shutil.copyfile(path,original)
scope={'additionalPaths':[path],'promotedInherited':[{'path':path,'originalSHA256':entry['sha256'],'originalSnapshot':str(original).replace('\\','/')}],'initialUnowned':11452,'remainingUnownedAfterCombined':11450,'expectedScopeFiles':31,'baseApprovedScope':str(b/'approved-native-validation-scope.json').replace('\\','/'),'baseApprovedScopeSHA256':sha(b/'approved-native-validation-scope.json')}
write(b/'proposed-bdd-harness-scope.json',json.dumps(scope,indent=2))
for source,target in [('pre-implementation-gate.json','pre-implementation-gate-before-bdd-harness.json'),('frozen-implementation.json','frozen-implementation-before-bdd-harness.json')]:shutil.copyfile(b/source,b/target)
stage1=read(path).replace('readFileSync,writeFileSync,mkdirSync','readFileSync,writeFileSync,mkdirSync,mkdtempSync',1)
eol='\r\n' if '\r\n' in stage1 else '\n'
old=f"const evidence=`.tmp/rich-block-tables-stage-1-bdd-${{process.pid}}`;{eol}mkdirSync(evidence,{{recursive:true}});";new=f"mkdirSync('.tmp',{{recursive:true}});{eol}const evidence=mkdtempSync(`.tmp/rich-block-tables-stage-1-bdd-${{process.pid}}-`);";assert old in stage1;stage1=stage1.replace(old,new,1)
old="'--grep',pattern,'--reporter=json'";new="'--grep',pattern,'--retries=0',`--output=${evidence}/artifacts-${subject.id}-${signature}`,'--reporter=json'";assert stage1.count(old)==1;stage1=stage1.replace(old,new,1)
needle="  assert('unexpected'in raw.stats&&raw.stats.unexpected===0,'Browser acceptance failure');";assert needle in stage1;stage1=stage1.replace(needle,needle+"\r\n  assert('flaky'in raw.stats&&raw.stats.flaky===0,'Flaky browser acceptance is not a pass');\r\n  assert('skipped'in raw.stats&&raw.stats.skipped===0,'Skipped browser acceptance is not a pass');",1)
write(b/'proposed-bdd-harness-stage1.steps.ts.txt',stage1)
stage2=read('tests/bdd/steps/rich-block-tables-stage-2.steps.ts').replace('{mkdirSync,readFileSync}','{mkdirSync,mkdtempSync,readFileSync}',1)
old="const directory=`.tmp/rich-block-tables-stage-2-bdd-${process.pid}`;mkdirSync(directory,{recursive:true});";new="mkdirSync('.tmp',{recursive:true});const directory=mkdtempSync(`.tmp/rich-block-tables-stage-2-bdd-${process.pid}-`);";assert old in stage2;stage2=stage2.replace(old,new,1)
old="'--retries=0','--reporter=json'";new="'--retries=0',`--output=${directory}/${scenario.id}-artifacts`,'--reporter=json'";assert stage2.count(old)==1;stage2=stage2.replace(old,new,1);write(b/'proposed-bdd-harness-stage2.steps.ts.txt',stage2)
control=read('docs/phase-control/CURRENT_PHASE.md').replace('PHASE_STATUS: IMPLEMENTATION','PHASE_STATUS: PLANNING',1).replace('IMPLEMENTATION_SCOPE:\r\n','IMPLEMENTATION_SCOPE:\r\n- '+path+'\r\n',1);write(b/'proposed-bdd-harness-control.md',control)
# Keep the native scope approval immutable; compose one new explicitly approved promotion.
audit=read(b/'audit-scope.mjs');needle='scope.push(...extension.additionalPaths);';assert audit.count(needle)==1
addition="""
const harness=json(`${base}/approved-bdd-harness-scope.json`),harnessApproval=json(`${base}/pre-bdd-harness-review.json`),harnessManifestPath=`${base}/bdd-harness-repair-manifest.json`,harnessManifest=json(harnessManifestPath);
if(harnessApproval.gateStatus!=='PASS'||harnessApproval.reviewType!=='PRE_BDD_HARNESS_REPAIR'||harnessApproval.reviewedArtifacts[harnessManifestPath]!==hash(harnessManifestPath)||harnessManifest.inputs[`${base}/proposed-bdd-harness-scope.json`].sha256!==hash(`${base}/approved-bdd-harness-scope.json`)||harness.baseApprovedScopeSHA256!==hash(harness.baseApprovedScope))throw Error('Unapproved BDD harness scope');
for(const promoted of harness.promotedInherited){const original=initial.entries.find(e=>e.path===promoted.path);if(!original?.exists||original.sha256!==promoted.originalSHA256||hash(promoted.originalSnapshot)!==original.sha256)throw Error('BDD dependency original was not preserved');}
scope.push(...harness.additionalPaths);extension.promotedInherited.push(...harness.promotedInherited);extension.remainingUnowned=harness.remainingUnownedAfterCombined;extension.expectedScopeFiles=harness.expectedScopeFiles;
""";audit=audit.replace(needle,needle+addition,1);audit=audit.replace("if(process.argv.includes('--freeze'))", "if(files.length!==extension.expectedScopeFiles)throw Error('Implementation scope count changed');\nif(process.argv.includes('--freeze'))",1);write(b/'proposed-bdd-harness-audit.mjs',audit)
complete=read(b/'audit-complete-changes.mjs');needle="const extension=json(`${b}/approved-native-validation-scope.json`);scope.push(...extension.additionalPaths);";assert needle in complete;complete=complete.replace(needle,needle+"\nconst certificate=JSON.parse(execFileSync(process.execPath,[`${b}/audit-scope.mjs`,'--check'],{encoding:'utf8'}));if(certificate.result!=='PASS')throw Error('Missing scope approval');scope.push(...json(`${b}/approved-bdd-harness-scope.json`).additionalPaths);",1).replace('inheritedVerified!==11451','inheritedVerified!==certificate.inheritedUnchanged');write(b/'proposed-bdd-harness-complete-audit.mjs',complete)
collector=read(b/'collect-acceptance.py').replace("ledger['scope']['inheritedUnchanged']==11451","ledger['scope']['inheritedUnchanged']==11450").replace("ledger['scope']['approvedPromotions']==1","ledger['scope']['approvedPromotions']==2").replace("ledger['scope']['preservedPromotedSnapshots']==1","ledger['scope']['preservedPromotedSnapshots']==2").replace("ledger['scope']['existingScopeFiles']==30","ledger['scope']['existingScopeFiles']==31")
collector=collector.replace("if start-2<=p.stat().st_ctime<=end+2]","if start-2<=p.stat().st_ctime<=end+2 and any(p.glob('*.json'))]",1)
insert="""
def verify_bdd_artifacts(d,original,copied,artifacts):
 assert '--retries=0' in d['config']['argv'],'BDD browser retries not explicitly disabled'
 for project in d['config']['projects']:
  assert project['retries']==0,'BDD project retry policy'
  Path(project['outputDir']).resolve().relative_to(original.resolve())
 def scan(value):
  for spec in value.get('specs',[]):
   for test in spec['tests']:
    for result in test['results']:
     for attachment in result.get('attachments',[]):
      if 'path' in attachment:
       source=Path(attachment['path']);relative=source.resolve().relative_to(original.resolve());target=copied/relative
       assert source.is_file() and target.is_file() and hash(source)==hash(target),(source,target)
       artifacts.append({'source':str(source),'copy':str(target),'sha256':hash(target)})
  for suite in value.get('suites',[]):scan(suite)
 scan(d)
""";collector=collector.replace('for stage,count in [(2,33),(1,43)]:',insert+'\nfor stage,count in [(2,33),(1,43)]:',1).replace('shutil.copytree(dirs[0],dest);entries={}','shutil.copytree(dirs[0],dest);entries={};artifacts=[]',1)
needle="if 'stats' in raw:results(raw);assert raw['stats']['expected']>0 and not any(raw['stats'][k] for k in ['skipped','unexpected','flaky'])";assert needle in collector;collector=collector.replace(needle,needle+';verify_bdd_artifacts(raw,dirs[0],dest,artifacts)',1).replace("'scenarios':count,'result':'PASS'","'scenarios':count,'artifacts':artifacts,'result':'PASS'",1);write(b/'proposed-bdd-harness-collector.py',collector)
archive=read(b/'check-archive-integrity.mjs');needle='scope.push(...extension.additionalPaths);';assert archive.count(needle)==1
addition="""
const harness=json(`${base}/evidence/approved-bdd-harness-scope.json`),harnessApproval=json(`${base}/evidence/pre-bdd-harness-review.json`),harnessManifestPath=`${oldRoot}/evidence/bdd-harness-repair-manifest.json`,harnessManifest=json(relocate(harnessManifestPath));if(harnessApproval.gateStatus!=='PASS'||harnessApproval.reviewType!=='PRE_BDD_HARNESS_REPAIR'||harnessApproval.reviewedArtifacts[harnessManifestPath]!==hash(relocate(harnessManifestPath))||harnessManifest.inputs[`${oldRoot}/evidence/proposed-bdd-harness-scope.json`].sha256!==hash(`${base}/evidence/approved-bdd-harness-scope.json`)||harness.baseApprovedScopeSHA256!==hash(relocate(harness.baseApprovedScope)))throw Error('Unapproved archived BDD scope');for(const promoted of harness.promotedInherited){const original=json(`${base}/evidence/handoff/inherited-dirty-inventory.json`).entries.find(e=>e.path===promoted.path);if(!original?.exists||original.sha256!==promoted.originalSHA256||hash(relocate(promoted.originalSnapshot))!==original.sha256)throw Error('BDD dependency original drift');}scope.push(...harness.additionalPaths);
""";archive=archive.replace(needle,needle+addition,1).replace('inherited!==11451','inherited!==11450').replace('approvedPromotions:1','approvedPromotions:2');write(b/'proposed-bdd-harness-archive.mjs',archive)
verify=read(b/'prepare-verification.mjs').replace('30-file','31-file').replace('remaining paths','remaining paths').replace('one explicitly reviewed dependency was promoted and11451','two explicitly reviewed dependencies were promoted and11450');write(b/'proposed-bdd-harness-verification.mjs',verify)
write(b/'bdd-harness-repair-decision.md','''# Explicit previous-phase BDD harness repair

The final-9 product freeze passed full verify993, all3 budgets, desktop6 and stage2 BDD. Stage1 BDD failed RBT02: its child timed out at the initial readonly-paragraph click, then passed retry1; Cucumber correctly rejected flaky-only stats. This is not accepted execution. The raw43 child reports are immutably copied in final-9-failed-bdd1-children. The original timeout trace/error-context were deleted by later child invocations reusing default test-results; this historical trace gap cannot be repaired or claimed complete.

Twenty strict RBT02 diagnostic runs on the unchanged product/E2E fixture passed with retries0 and retained traces. They do not establish a precise transient cause and are not acceptance. No production or E2E click workaround is justified from the missing original trace. Any recurring failure must be diagnosed from preserved new evidence, not dismissed through repeated attempts.

The pre-existing stage1 binding omitted --retries=0 and reused one output directory. Explicitly promote only tests/bdd/steps/rich-block-tables-stage-1.steps.ts into this active repair, after fresh independent PRE and actual machine PRE. Preserve its initial inventory bytes/hash a8f4e7e9e8e1ec7ea17fc21f480bf656344d6f5114c740110d7d3dcf9175d877 and the original11452-entry audit unchanged. Together with the prior native section promotion there are2 approved inherited promotions,11450 unchanged inherited paths and31 frozen implementation/test/fixture files. No production path is added or edited.

Both bindings allocate fresh mkdtemp parent directories and per-scenario output directories. Stage1 explicitly disables retries and rejects skipped/flaky stats. Stage2 keeps its existing retries0 and gains artifact isolation. Keep every original behavior assertion, scenario, fixture, seed, timeout, input and threshold. Collector validates actual retry configuration, one passed result, output containment, and byte-identical copied attachments; empty unrelated Cucumber directories cannot masquerade as executed reports. Native scope approval remains immutable and is composed with a separately reviewed one-path extension. Audit/archive helpers verify both approvals and original snapshots.

BDD quality scenarios: Given a browser child inherits retry1, When runtime evidence is audited, Then the harness contract is RED. Given successive BDD invocations, When real scenarios execute, Then retry configuration is0, outputs are inside distinct owned parents, prior report/artifact hashes remain unchanged and selected tests really pass. Add the executable evidence contract before binding changes; retain actual RED on old runtime data. After actual PRE run focused stage1 twice and stage2 once plus contract GREEN, then freeze31 and run all14 verify-first commands. Full POST, actual POST and fresh archive review remain mandatory; no historical diagnostic substitutes acceptance.
''')
write(base/'design.md',read(base/'design.md')+'\nBDD harness boundary repair: explicitly add only tests/bdd/steps/rich-block-tables-stage-1.steps.ts to scope, preserving original dirty bytes/hash and composing approvals with the prior native scope. Combined scope31, promotions2, remaining inherited11450. Both bindings use fresh owned parents/per-scenario artifacts; stage1 enforces retry0 and skipped/flaky rejection. Runtime evidence audit validates actual CLI policy and artifact containment/checksums. A historical RBT02 timeout trace was lost by the old shared output directory and remains unavailable; preserve its raw failure JSON honestly. Twenty unchanged strict diagnostic cases passed but do not prove the transient cause or replace acceptance. No product/E2E click change is proposed. Fresh independent PRE/actualPRE, focused evidence contract and complete14-command verify-first acceptance remain required.\n')
print(json.dumps({'prepared':'TEST_HARNESS_PROPOSAL_ONLY','originalSHA256':entry['sha256'],'expectedScope':31,'remainingInherited':11450,'productionWritten':False}))
