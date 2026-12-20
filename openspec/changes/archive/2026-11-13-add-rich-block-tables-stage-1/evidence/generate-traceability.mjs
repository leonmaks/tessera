import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const base='openspec/changes/add-rich-block-tables-stage-1/evidence';
const files=['tests/unit/rich-tables.test.ts','tests/unit/rich-table-commands.test.ts','tests/unit/rich-table-keyboard.test.ts','tests/unit/rich-table-clipboard.test.ts','tests/unit/rich-table-selection.test.ts','tests/unit/rich-table-settlement.test.ts','tests/unit/rich-table-interchange.test.ts','tests/property/rich-block-tables.test.ts','tests/contracts/rich-block-tables.test.ts','tests/parity/rich-block-tables.test.ts','tests/e2e/rich-block-tables.spec.ts','tests/desktop/rich-block-tables.spec.ts'];
const map=new Map(Array.from({length:31},(_,i)=>[`RBT${String(i+1).padStart(2,'0')}`,[]]));
for(const path of files)readFileSync(path,'utf8').split(/\r?\n/).forEach((line,index)=>{if(!/\b(?:it|test)(?:\.each)?\(/.test(line))return;for(const id of new Set(line.match(/\bRBT\d+\b/g)??[]))map.get(id)?.push(`${path}:${index+1}`);});
for(const[id,tests]of map)if(!tests.length)throw Error(`Missing test trace for ${id}`);
const cases=JSON.parse(readFileSync('tests/fixtures/editor/rich-tables/corpus.json','utf8')).map(c=>c.name);
const reports=['final-browser-v12.json','final-bdd-v11.txt','final-desktop-v10.txt','final-parity-v8.txt','final-verify-v12.txt'];
const reportStatus=reports.map(name=>{const path=`${base}/${name}`;if(!existsSync(path))return`- ${name}: not executed yet`;const raw=readFileSync(path,'utf8');if(name.endsWith('.json')){try{const data=JSON.parse(raw.slice(raw.indexOf('{')));return`- ${name}: ${JSON.stringify(data.stats)}`;}catch{return`- ${name}: running/incomplete`;}}return`- ${name}: inspect the retained command log; completion is not inferred from file existence`;});
const rows=[...map].map(([id,tests])=>`| ${id} | ${tests.map(test=>'`'+test+'`').join('<br>')} |`);
writeFileSync(`${base}/traceability.md`,[
'# Stage1 observable behavior traceability','',
'All31 RBT identifiers map to independently asserted actual tests. The BDD bridge selects these tests and requires at least one executed pass with no failures. Twelve retained settlement/Escape declarations map by exact scenario name to browser regressions in the same e2e file. Validator/runtime regressions remain covered additionally by editor-runtime, rich-editor-section and journal-block-metadata suites.','',
'| Scenario | Test evidence |','|---|---|',...rows,'',
'## Fixtures and evidence kinds','',
`- Canonical native-codec corpus: ${cases.join(', ')} (tests/fixtures/editor/rich-tables/corpus.json).`,
'- Permanent regressions: left-header-single-column.json; trailing-empty-one-column.tsv. Generated seeds20261112â€“20261118 remain fixed. Legacy geometry fixtures cover ragged rows, overlong/colliding spans, width conflicts and a safe merged control.',
'- Native graph fixture: tests/fixtures/parity/rich-tables/graph.json; pinned Shadow native worker provenance and actual Undo. No native rich-table UI equivalence is claimed.',
'- Browser clipboard cases execute the real article/table handlers using synthetic clipboard payloads, without changing the OS clipboard. HTML includes profile-rich matrices and ordinary spreadsheet markup; TSV includes quotes, multiline text and trailing empties.',
'- Electron tests use independent temporary user profiles and real owner restarts on page, journal and event surfaces; custom-scheme fetch response gating is a qualified test adapter.',
'- Performance raw samples: performance-raw.json, native keydown120inputs with20warmup, unchanged100/1500/1000ms budgets. Failed raw samples/profiles/RCA remain retained.','',
'## Final command records','',...reportStatus,'',
'Final lifecycle completion requires the actual exit codes recorded in the verification ledger and fresh POST evidence; this generated mapping does not approve implementation.',''
].join('\n'));
console.log(`Mapped ${map.size} RBT identifiers across ${files.length} test files.`);
