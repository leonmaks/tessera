from pathlib import Path
import json,re,hashlib
b=Path('openspec/changes/add-rich-block-tables-stage-2/evidence')
def read(p):return Path(p).read_bytes().decode()
def write(p,s):Path(p).write_bytes(s.encode())
# Report counts come from validated current evidence, never global digit replacement.
p=b/'proposed-bdd-harness-verification.mjs';s=read(p);start=s.index('Strict all-spec validation, native parity, full pnpm verify,');end=s.index('\n',start)
s=s[:start]+"Strict all-spec validation, native parity, full pnpm verify, architecture/type/scope checks passed on the same ${Object.keys(acceptance.implementation.fingerprints).length}-file freeze. Original${acceptance.scope.initialUnowned}-entry inherited audit remains preserved. Approved inherited promotions: ${acceptance.scope.approvedPromotions}; remaining byte-identical paths: ${acceptance.scope.inheritedUnchanged}. See inherited-preservation-audit.json, pre-native-validation-review.json and pre-bdd-harness-review.json."+s[end:];assert '11462' not in s and '11461' not in s;write(p,s)
# Windows-generated ledger paths keep their original bytes; resolution normalizes separators.
p=b/'proposed-bdd-harness-archive.mjs';s=read(p);s="import {resolve} from 'node:path';\n"+s
old="relocate=p=>p===oldRoot?base:p.startsWith(oldRoot+'/')?base+p.slice(oldRoot.length):p;";assert old in s
new="""relocate=value=>{const path=value.split(String.fromCharCode(92)).join('/');if(path===oldRoot)return base;if(path.startsWith(oldRoot+'/'))return base+path.slice(oldRoot.length);const current=resolve(base).split(String.fromCharCode(92)).join('/');for(const from of [relocation.oldAbsoluteRoot,relocation.newAbsoluteRoot].filter(value=>typeof value==='string')){if(path===from)return current;if(path.startsWith(from+'/'))return current+path.slice(from.length);}return path;};""";s=s.replace(old,new,1)
needle="const control=readFileSync('docs/phase-control/CURRENT_PHASE.md'";assert needle in s
extra="""const acceptance=json(`${base}/evidence/acceptance.json`);let bddReports=0,bddArtifacts=0;for(const run of Object.values(acceptance.bddChildren)){for(const[path,entry]of Object.entries(run.reports)){if(hash(relocate(path))!==entry.sha256)throw Error('Archived BDD child drift');bddReports++;}for(const entry of run.artifacts??[]){if(hash(relocate(entry.copy))!==entry.sha256)throw Error('Archived BDD artifact drift');bddArtifacts++;}}
""";s=s.replace(needle,extra+needle,1).replace('approvedPromotions:2,locked:true','approvedPromotions:2,bddReports,bddArtifacts,locked:true');write(p,s)
p=b/'prepare-archive.mjs';s=read(p);s="import {resolve} from 'node:path';\n"+s
old="{oldRoot,newRoot,rule:'Replace only the leading oldRoot prefix. Historical source versions resolve by exact SHA256 to preserved immutable copies; reports and embedded paths are never rewritten.'";assert old in s
new="{oldRoot,newRoot,oldAbsoluteRoot:resolve(oldRoot).split(String.fromCharCode(92)).join('/'),newAbsoluteRoot:resolve(newRoot).split(String.fromCharCode(92)).join('/'),rule:'Normalize platform path separators when resolving, then replace only a matching leading old/new relative or recorded absolute root prefix. Historical versions resolve by exact SHA256; report bytes and embedded paths are never rewritten.'";s=s.replace(old,new,1);write(b/'proposed-bdd-harness-prepare-archive.mjs',s)
source=next(p for p in (b/'final-9-failed-bdd1-children').glob('*RBT02*.json'));data=json.loads(source.read_bytes());missing=[]
def visit(value):
 for spec in value.get('specs',[]):
  for test in spec['tests']:
   for result in test['results']:
    for artifact in result.get('attachments',[]):
     if 'path' in artifact:missing.append({'path':artifact['path'],'exists':Path(artifact['path']).is_file()})
 for suite in value.get('suites',[]):visit(suite)
visit(data);assert missing and not any(entry['exists'] for entry in missing)
write(b/'bdd-harness-old-artifact-gap.json',json.dumps({'source':str(source).replace('\\','/'),'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'originalArtifacts':missing,'note':'Original trace/error-context unavailable after old shared-output cleanup. Raw failure JSON is preserved; no restoration claim.'},indent=2))
raw=b/'RBT02-cold-start-diagnostic.txt';text=read(raw);match=re.search(r'\{\s*"config"',text);diagnostic=json.JSONDecoder().raw_decode(text[match.start():])[0];carrier=b/'RBT02-cold-start-diagnostic-artifacts/runtime-report.json';write(carrier,json.dumps(diagnostic,ensure_ascii=False,indent=2));assert json.loads(carrier.read_bytes())==diagnostic
write(b/'bdd-harness-diagnostic-carrier.json',json.dumps({'source':str(raw).replace('\\','/'),'sourceSHA256':hashlib.sha256(raw.read_bytes()).hexdigest(),'normalizedJSON':str(carrier).replace('\\','/'),'normalizedSHA256':hashlib.sha256(carrier.read_bytes()).hexdigest(),'operation':'Decode existing native JSON from command prefix; preserve original raw output; no result fields changed.','diagnosticOnly':True},indent=2))
p=b/'bdd-harness-repair-decision.md';s=read(p).replace('\n+','\n');s+='\nArtifact closeout also resolves Windows separator and recorded absolute-root variants without rewriting historical report bytes, and explicitly checks copied BDD report/artifact hashes after archive. Verification-report counts are derived from validated acceptance rather than hardcoded copy; a pre-execution report-helper digit-replacement typo is corrected without altering any inventory, assertion or executed result. These process-only proposals require review with the binding repair.\n';write(p,s)
print('Completed exact metadata proposals and preserved honest historical trace-gap witness; no product or binding source written.')
