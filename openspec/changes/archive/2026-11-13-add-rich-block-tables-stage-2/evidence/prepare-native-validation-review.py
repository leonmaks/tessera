import json,hashlib,shutil
from pathlib import Path
b=Path('openspec/changes/add-rich-block-tables-stage-2/evidence')
def read(p):return Path(p).read_bytes().decode('utf8')
def write(p,s):Path(p).write_bytes(s.encode('utf8'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
section='packages/editor-ui/src/rich-section-extension.ts'
inventory=json.loads(read(b/'handoff/inherited-dirty-inventory.json'))
entry=next(e for e in inventory['entries'] if e['path']==section)
assert entry['exists'] and sha(section)==entry['sha256']
original=b/'native-validation-original-section.ts.txt'
if original.exists():assert sha(original)==entry['sha256']
else:shutil.copyfile(section,original)
scope={'additionalPaths':[section,'packages/editor-ui/src/rich-document-validation.ts'],'promotedInherited':[{'path':section,'originalSHA256':entry['sha256'],'originalSnapshot':str(original).replace('\\','/')}],'initialUnowned':11452,'remainingUnowned':11451,'expectedScopeFiles':30}
write(b/'proposed-native-validation-scope.json',json.dumps(scope,indent=2))
control=read('docs/phase-control/CURRENT_PHASE.md').replace('PHASE_STATUS: IMPLEMENTATION','PHASE_STATUS: PLANNING',1)
control=control.replace('IMPLEMENTATION_SCOPE:\r\n','IMPLEMENTATION_SCOPE:\r\n- '+section+'\r\n- packages/editor-ui/src/rich-document-validation.ts\r\n',1)
assert section in control
write(b/'proposed-native-validation-control.md',control)
tests=read('tests/contracts/rich-block-table-views.test.ts').replace("import {it,expect} from 'vitest';","import {it,expect,vi} from 'vitest';",1)
tests+='''
// Permanent performance-repair regressions: the original complete validator remains the oracle.
import fc from 'fast-check';
import {createRichSectionDocumentFilter} from '../../packages/editor-ui/src/rich-section-extension.js';
import {registerTableRowPermutation,consumeTableRowPermutation} from '../../packages/editor-ui/src/rich-document-validation.js';
const originalSectionAccepts=(doc:State['doc']):boolean=>{try{parseRichDocument(normalizeDraft(sectionDocumentFromEditor(doc.toJSON())));return true;}catch{return false;}};
function permutedDocument(doc:State['doc'],order:readonly number[]):State['doc']{const table=doc.child(0),next=table.type.create(table.attrs,order.map(i=>table.child(i)),table.marks);return doc.type.create(doc.attrs,[next,...Array.from({length:doc.childCount-1},(_,i)=>doc.child(i+1))],doc.marks);}
function replacementTransaction(before:State['doc'],after:State['doc']):State['tr']{return StateClass.create({schema,doc:before,selection:Selection.create(before,4),plugins:[]}).tr.replaceWith(0,before.content.size,after.content);}
it('RTS207 checked permutations preserve full validation and reuse only a validated native base',()=>{
 const before=fixture(),after=permutedDocument(before,[0,2,1]),tr=replacementTransaction(before,after),errors:string[]=[],filter=createRichSectionDocumentFilter(message=>errors.push(message));
 expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);const first=vi.spyOn(before,'toJSON');expect(filter(tr)).toBe(originalSectionAccepts(tr.doc));expect(first).toHaveBeenCalledTimes(1);first.mockRestore();
 const back=replacementTransaction(tr.doc,before);expect(registerTableRowPermutation(tr.doc,back.doc,0)).toBe(true);const base=vi.spyOn(tr.doc,'toJSON'),target=vi.spyOn(back.doc,'toJSON');expect(filter(back)).toBe(true);expect(base).not.toHaveBeenCalled();expect(target).not.toHaveBeenCalled();expect(errors).toEqual([]);base.mockRestore();target.mockRestore();
});
it('RTS207 row-permutation proof is consumed once and cannot be forged by transaction metadata',()=>{
 const before=fixture(),tr=replacementTransaction(before,permutedDocument(before,[0,2,1]));expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);expect(consumeTableRowPermutation(tr.doc)).toBe(before);expect(consumeTableRowPermutation(tr.doc)).toBeUndefined();
 tr.setMeta('validated',true).setMeta('richTableRowPermutation',true);const serialize=vi.spyOn(tr.doc,'toJSON');expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(true);expect(serialize).toHaveBeenCalledTimes(1);serialize.mockRestore();
});
it('RTS207 proof rejects changed first row, payloads, counts, markup and unrelated root nodes',()=>{
 const before=fixture(),table=before.child(0),rows=Array.from({length:table.childCount},(_,i)=>table.child(i)),tail=before.child(1);
 const root=(next:State['doc'],end=tail)=>before.type.create(before.attrs,[next,end]);
 const changedRow=rows[1]!.type.create(rows[1]!.attrs,[rows[1]!.child(0).type.create(rows[1]!.child(0).attrs,schema.nodes.paragraph!.create(null,schema.text('changed'))),rows[1]!.child(1)]);
 const cases=[permutedDocument(before,[1,0,2]),root(table.type.create(table.attrs,[rows[0]!,changedRow,rows[2]!])),root(table.type.create(table.attrs,[rows[0]!,rows[1]!,rows[1]!])),root(table.type.create(table.attrs,rows.slice(0,2))),root(table.type.create({...table.attrs,style:'changed'},rows)),root(table,schema.nodes.paragraph!.create(null,schema.text('other')))];
 // Unknown attributes may be removed by a native schema: retain only an actual markup change.
 for(const after of cases.filter((node,index)=>index!==4||!node.child(0).sameMarkup(table))){expect(registerTableRowPermutation(before,after,0)).toBe(false);expect(consumeTableRowPermutation(after)).toBeUndefined();const tr=replacementTransaction(before,after);expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(originalSectionAccepts(tr.doc));}
 expect(registerTableRowPermutation(before,before,-1)).toBe(false);expect(registerTableRowPermutation(before,before,0.5)).toBe(false);expect(registerTableRowPermutation(before,before,2)).toBe(false);
});
it('RTS207 ordinary edits retain full validation after a proven sort',()=>{
 const before=fixture(),sorted=replacementTransaction(before,permutedDocument(before,[0,2,1])),filter=createRichSectionDocumentFilter(()=>{});registerTableRowPermutation(before,sorted.doc,0);expect(filter(sorted)).toBe(true);
 const state=StateClass.create({schema,doc:sorted.doc,selection:Selection.create(sorted.doc,4),plugins:[]}),typed=state.tr.insertText('ordinary'),serialize=vi.spyOn(typed.doc,'toJSON');expect(filter(typed)).toBe(originalSectionAccepts(typed.doc));expect(serialize).toHaveBeenCalledTimes(2);serialize.mockRestore();
});
it('RTS207 invalid unseen bases and actual targets retain the original rejection and message',()=>{
 const before=fixture(),row=before.child(0).child(0),wide=row.type.create(row.attrs,Array.from({length:101},()=>row.child(0))),table=before.child(0).type.create(before.child(0).attrs,[wide,wide,wide]),invalid=before.type.create(before.attrs,[table,before.child(1)]),tr=replacementTransaction(before,invalid),errors:string[]=[];
 expect(originalSectionAccepts(tr.doc)).toBe(false);expect(createRichSectionDocumentFilter(message=>errors.push(message))(tr)).toBe(false);expect(errors).toEqual(['Формат не поддерживается внутри секции. Исходный текст сохранён.']);
 const invalidSort=replacementTransaction(invalid,invalid);expect(registerTableRowPermutation(invalid,invalidSort.doc,0)).toBe(true);const rejected:string[]=[];expect(createRichSectionDocumentFilter(message=>rejected.push(message))(invalidSort)).toBe(false);expect(rejected).toEqual(errors);
});
it('RTS207 repeated complete rows are a multiset and cannot be duplicated by a proof',()=>{
 const original=fixture(),table=original.child(0),a=table.child(1),b=table.child(2),before=original.type.create(original.attrs,[table.type.create(table.attrs,[table.child(0),a,a,b]),original.child(1)]),after=permutedDocument(before,[0,3,1,2]);expect(registerTableRowPermutation(before,after,0)).toBe(true);expect(consumeTableRowPermutation(after)).toBe(before);expect(registerTableRowPermutation(before,permutedDocument(before,[0,3,3,1]),0)).toBe(false);
});
it('RTS207 generated fixed-first-row native permutations are equivalent to the original validator',()=>{
 fc.assert(fc.property(fc.shuffledSubarray([1,2,3,4,5],{minLength:5,maxLength:5}),(order)=>{const canonical=createRichTable({rows:6,columns:3,headers:'both'}),before=schema.nodeFromJSON(canonicalDocumentToEditor({type:'doc',schema:1,content:[canonical,{type:'paragraph',content:[]}]})),tr=replacementTransaction(before,permutedDocument(before,[0,...order]));expect(registerTableRowPermutation(before,tr.doc,0)).toBe(true);expect(createRichSectionDocumentFilter(()=>{})(tr)).toBe(originalSectionAccepts(tr.doc));}),{seed:20261124,numRuns:100});
});
'''
write(b/'proposed-native-validation-contracts.ts.txt',tests)
# Every adaptation explicitly binds the original promotion to the independently reviewed manifest.
audit=read(b/'audit-scope.mjs')
audit=audit.replace("const processPaths=", "const extension=json(`${base}/approved-native-validation-scope.json`),approval=json(`${base}/pre-native-validation-review.json`),manifestPath=`${base}/native-validation-repair-manifest.json`,manifest=json(manifestPath);\nif(approval.gateStatus!=='PASS'||approval.reviewType!=='PRE_NATIVE_VALIDATION_REPAIR'||approval.reviewedArtifacts[manifestPath]!==hash(manifestPath)||manifest.inputs[`${base}/proposed-native-validation-scope.json`].sha256!==hash(`${base}/approved-native-validation-scope.json`))throw Error('Unapproved scope extension');\nconst initial=json(`${base}/handoff/inherited-dirty-inventory.json`);for(const promoted of extension.promotedInherited){const original=initial.entries.find(e=>e.path===promoted.path);if(!original?.exists||original.sha256!==promoted.originalSHA256||hash(promoted.originalSnapshot)!==original.sha256)throw Error('Promoted dependency original was not preserved');}scope.push(...extension.additionalPaths);\nconst processPaths=",1)
audit=audit.replace("existingScopeFiles:files.length","existingScopeFiles:files.length,initialUnowned:extension.initialUnowned,approvedPromotions:extension.promotedInherited.length,preservedPromotedSnapshots:extension.promotedInherited.length")
audit=audit.replace("console.log(JSON.stringify", "if(unchanged!==extension.remainingUnowned)throw Error('Inherited audit count changed');\nconsole.log(JSON.stringify",1)
write(b/'proposed-native-validation-audit.mjs',audit)
collector=read(b/'proposed-render-repair-collector.py').replace("assert ledger['scope']['inheritedUnchanged']==11452","assert ledger['scope']['initialUnowned']==11452 and ledger['scope']['inheritedUnchanged']==11451 and ledger['scope']['approvedPromotions']==1 and ledger['scope']['preservedPromotedSnapshots']==1 and ledger['scope']['existingScopeFiles']==30")
write(b/'proposed-native-validation-collector.py',collector)
archive=read(b/'check-archive-integrity.mjs')
archive=archive.replace("const own=p=>", "const extension=json(`${base}/evidence/approved-native-validation-scope.json`),approval=json(`${base}/evidence/pre-native-validation-review.json`),manifestPath=`${oldRoot}/evidence/native-validation-repair-manifest.json`,manifest=json(relocate(manifestPath));if(approval.gateStatus!=='PASS'||approval.reviewedArtifacts[manifestPath]!==hash(relocate(manifestPath))||manifest.inputs[`${oldRoot}/evidence/proposed-native-validation-scope.json`].sha256!==hash(`${base}/evidence/approved-native-validation-scope.json`))throw Error('Unapproved archived scope extension');for(const promoted of extension.promotedInherited){const original=json(`${base}/evidence/handoff/inherited-dirty-inventory.json`).entries.find(e=>e.path===promoted.path);if(!original?.exists||original.sha256!==promoted.originalSHA256||hash(relocate(promoted.originalSnapshot))!==original.sha256)throw Error('Promoted original drift');}scope.push(...extension.additionalPaths);\nconst own=p=>",1)
archive=archive.replace("const control=readFileSync", "if(inherited!==11451)throw Error('Archived inherited count mismatch');\nconst control=readFileSync",1)
archive=archive.replace("inheritedUnchanged:inherited,locked:true","inheritedUnchanged:inherited,initialUnowned:11452,approvedPromotions:1,locked:true")
write(b/'proposed-native-validation-archive.mjs',archive)
architecture=read('docs/ARCHITECTURE.md')+'\n\n### Checked native row-permutation validation reuse (stage2)\n\nThe section editor retains the complete section/canonical/schema validator for ordinary edits and all unproved documents. A private one-use proof checks a root-table permutation of the exact complete native row objects, unchanged first row, document/table markup and every other root node. The section filter alone owns a WeakSet of documents accepted by that validator; an unseen weakly referenced base is fully validated before reuse. Proofs retain no strong historical chain. This derived renderer validation cache does not authorize graph mutations; every semantic graph command retains strict worker validation.\n'
write(b/'proposed-native-validation-architecture.md',architecture)
design=Path('openspec/changes/add-rich-block-tables-stage-2/design.md')
s=read(design)
old='Renderer repair proposal after final-5 failure:'
if old in s:s=s[:s.index(old)]
s+='''Renderer validation repair after final-5 failure: rejected scroll-control and React boundary-transition hypotheses remain preserved as diagnostics. Exact scope amendment adds existing packages/editor-ui/src/rich-section-extension.ts and new private packages/editor-ui/src/rich-document-validation.ts. Preserve the promoted dependency's initial bytes/hash and all11452 original unowned audit entries; remaining11451 stay unchanged. Memoize original-pass table presence by immutable source identity and pass lifetime in main.tsx. Runtime-check complete row-object permutations with identical first row, document/table markup and other root nodes, consume proofs once and retain only weak bases. Only the section filter's own fully validated native bases can establish validity; unseen or unproved documents use the unchanged full validator, including rejection messages. Worker validation remains unchanged. Contract/property equivalence uses new seed20261124 without changing20261120–20261123. The two passing control-focus regressions remain guards, not evidence of a repaired defect. Fresh independent PRE and actual machine PRE authorize the exact source and audit-count promotion before implementation. No performance threshold, fixture, sample count, native event or parity assertion changes. Full acceptance and POST remain mandatory.\n'''
write(design,s)
print(json.dumps({'result':'PRE_PACKAGE_PREPARED','originalSectionSHA256':entry['sha256'],'productionWritten':False}))
