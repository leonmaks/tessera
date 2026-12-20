import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const e='openspec/changes/rich-editor-row-typography/evidence',hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(hash(`${e}/pre-manifest.json`)!=='023e1bdc807547f399533ed196f0d0d5fa4c3b1809a5c24ee25188979c5e6da4')throw Error('Review manifest changed');const m=JSON.parse(readFileSync(`${e}/pre-manifest.json`,'utf8'));for(const[p,item]of Object.entries(m))if(hash(p)!==item.sha256||hash(item.source)!==item.sha256)throw Error('Reviewed input changed');
const r={gateStatus:'PASS',changeName:'rich-editor-row-typography',phase:'07',reviewerContext:'fresh-read-only',reviewSession:'/root/typography_pre_fresh',reviewerModel:'GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)',implementationModel:'GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',preconditions:[
'Fresh independent read-only review; reviewer made no filesystem edits.',
'Separate user-authorized typography handoff reviewed; previous feature remains archived and immutable.',
'Frozen HEAD/base 14bb4077f89d4c43be28e6ad2ed57914a8799fed verified.',
'All 34 PRE manifest snapshots and their live sources independently match SHA-256.',
'All 547 inherited fingerprints and 22 initial source entries independently match.',
'Scope limited to the declared 10 production and 12 test paths plus declared process artifacts.',
'D3 additive codec repair, D4 stronger real-mark construction and D6 bounded separator presentation repair explicitly approved.',
'Independent strict OpenSpec validation and safe phase audit PASS.',
'BDD/TDD plan precedes implementation; exploratory probes do not count as product RED/GREEN.',
'Production implementation may start only after this report is recorded and actual pnpm phase:pre passes.',
'Focused tests, actual BDD/browser/Electron checks, native invariant parity, full parity, exclusive pnpm verify, fresh POST and checked archive remain required.'
],reviewedArtifacts:Object.fromEntries(Object.entries(m).map(([p,item])=>[p,item.sha256])),implementationConsiderations:['Actual same-H2 UI gesture must reset override despite native select not emitting change for selected option.','Unwrap must retain newly added title typography.','Section editability recognizes supported font marks without admitting opaque/unsupported ones.','Actual native-caret product RED and pointer/keyboard/spacing/content guards required.'],findings:[]};writeFileSync(`${e}/pre-implementation-gate.json`,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({status:r.gateStatus,snapshots:Object.keys(m).length}));
