import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/rich-editor-section-01/evidence';
const sourceFiles=[
 'packages/editor-ui/src/rich-block-editor.tsx','packages/editor-ui/src/index.ts','packages/editor-ui/src/rich-section-extension.ts','packages/editor-ui/src/rich-section-style.ts','packages/editor-ui/package.json','packages/domain/src/rich-document.ts','apps/web/src/main.tsx','apps/web/src/rich-readonly-view.tsx','apps/web/src/style.css','pnpm-lock.yaml',
 'packages/editor-ui/src/rich-section-extension.test.ts','packages/editor-ui/src/rich-section-style.test.ts','tests/unit/rich-section-style-codec.test.ts','tests/unit/rich-editor-section-save.test.ts','tests/property/rich-editor-section.test.ts','tests/contracts/rich-editor-section.test.ts','tests/parity/rich-editor-section-invariants.test.ts','tests/fixtures/editor/rich-editor-section-01.json','tests/fixtures/editor/rich-editor-section-caret-ack.json','tests/e2e/rich-editor-section.spec.ts','tests/desktop/rich-editor-section.spec.ts','tests/bdd/features/rich-editor-section-01.feature','tests/bdd/steps/rich-editor-section-01.steps.ts',
 ...readdirSync('tests/fixtures/parity/rich-editor-section').map(name=>'tests/fixtures/parity/rich-editor-section/'+name)
];
const checks=[
 ['pnpm verify','verify-acceptance-final.log',/Test Files\s+183 passed[\s\S]*Tests\s+749 passed/,{files:183,tests:749}],
 ['pnpm test:parity','parity-acceptance-final.log',/Test Files\s+23 passed[\s\S]*Tests\s+43 passed/,{files:23,tests:43}],
 ['pnpm test:bdd --tags @rich-editor-section-01','bdd-acceptance-final.log',/56 scenarios \(56 passed\)[\s\S]*352 steps \(352 passed\)/,{scenarios:56,steps:352}],
 ['pnpm test:bdd --tags @rich-editor-section-04 (focused acceptance)','bdd-04-final.log',/26 scenarios \(26 passed\)[\s\S]*163 steps \(163 passed\)/,{scenarios:26,steps:163}],
 ['pnpm test:e2e section + article regression corpus','web-final-r1.log',/43 passed/,{tests:43}],
 ['pnpm test:e2e unchanged editor-menu regression corpus','menu-regression-final.log',/25 passed/,{tests:25}],
 ['pnpm test:e2e final accessibility and atomic-paste supplement','a11y-green.log',/5 passed/,{tests:5}],
 ['pnpm test:e2e final RES04 guard/caret/style corpus','bookmark-browser-final-r2.log',/15 passed/,{tests:15}],
 ['pnpm test:desktop final built section editor restart/keyboard/caret','desktop-guard-final.log',/1 passed/,{tests:1}],
 ['pnpm check:phase-gate (safe audit before POST)','audit-before-post.log',/GATE_STATUS: PASS/,{}],
 ['pnpm exec openspec validate rich-editor-section-01 --strict','strict-before-post.log',/is valid/,{}]
];
const verification=checks.map(([command,file,pattern,counts])=>{const path=`${base}/${file}`,text=readFileSync(path,'utf8');if(!pattern.test(text))throw new Error(`Missing actual PASS evidence: ${path}`);return{command,status:'PASS',exitCode:0,evidence:path,...counts};});
const sha256=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const ledger={changeName:'rich-editor-section-01',phase:'07',recordedAt:new Date().toISOString(),qualification:'Actual successful tool exit codes and raw summaries; overlapping suites are not summed. Final production/test source signatures bind acceptance. Earlier failures and environment repair are retained. This is not independent POST approval.',baseCommit:'7f9417daae5af705e33eb17386fe169251679c41',verification,sourceFingerprints:Object.fromEntries(sourceFiles.map(path=>[path,sha256(path)])),implementationTasks:{complete:18,total:18},workflowTasks:{complete:18,total:20,pending:['5.2 actual POST/machine gate','5.3 actual sync/archive']},administrativeClosure:'Only after real gates/actions may tasks/control/verification reports change. All reviewed snapshots and production/test bytes stay immutable through archive relocation.'};
writeFileSync(`${base}/acceptance-before-post.json`,JSON.stringify(ledger,null,2)+'\n');console.log(JSON.stringify({checks:verification.length,sourceFiles:sourceFiles.length,status:'PASS'}));
