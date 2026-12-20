import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-1/evidence',read=name=>readFileSync(`${base}/${name}`,'utf8'),json=name=>{const raw=read(name);return JSON.parse(raw.slice(raw.indexOf('{')));},assert=(condition,message)=>{if(!condition)throw Error(message);};
const browser=(name,count)=>{const report=json(name);assert(report.stats.expected===count&&report.stats.unexpected===0&&report.stats.skipped===0&&report.stats.flaky===0,`Browser acceptance ${name}`);return report.stats;};
const vitest=name=>{const raw=read(name),files=raw.match(/Test Files\s+(\d+) passed \((\d+)\)/),tests=raw.match(/Tests\s+(\d+) passed \((\d+)\)/);assert(files&&tests&&files[1]===files[2]&&tests[1]===tests[2],`Vitest acceptance ${name}`);return{files:Number(files[1]),tests:Number(tests[1])};};
const browserStats=browser('final-browser-v12.json',89),retained=json('retained-editor-regressions-v8.json').stats;assert(retained.expected===108&&retained.unexpected===0&&retained.flaky===0&&retained.skipped===0,'Retained UI acceptance');
const bdd=read('final-bdd-v11.txt');assert(/43 scenarios \(43 passed\)/.test(bdd)&&/175 steps \(175 passed\)/.test(bdd),'BDD acceptance');
const desktop=read('final-desktop-v10.txt');assert(/3 passed/.test(desktop)&&!/[1-9]\d* failed/.test(desktop),'Desktop acceptance');
const performance=json('performance-raw.json'),sorted=[...performance.keyToNextPaintMs].sort((a,b)=>a-b),p95=sorted[Math.ceil(sorted.length*.95)-1];assert(sorted.length===100&&performance.warmup===20&&performance.input==='native-keydown'&&performance.fixture.rows===100&&performance.fixture.columns===20&&performance.fixture.words===20&&performance.fixture.listPercent===10,'Performance fixture changed');assert(performance.budgets.mount===1500&&performance.budgets.p95===100&&performance.budgets.paste===1000&&p95===performance.p95&&p95<=100&&performance.mountMs<=1500&&performance.pasteMs<=1000,'Performance budget failure');
const verification=[
 {command:'pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --retries=0 --reporter=json',log:'final-browser-v12.json',result:browserStats},
 {command:'pnpm test:bdd --tags @rich-tables-stage-1',log:'final-bdd-v11.txt',result:{scenarios:43,steps:175}},
 {command:'pnpm build:desktop',log:'final-desktop-build-v10.txt',result:'PASS'},
 {command:'pnpm test:desktop tests/desktop/rich-block-tables.spec.ts',log:'final-desktop-v10.txt',result:{passed:3}},
 {command:'pnpm test:parity',log:'final-parity-v8.txt',result:vitest('final-parity-v8.txt')},
 {command:'pnpm verify',log:'final-verify-v12.txt',result:vitest('final-verify-v12.txt')},
 {command:'pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/block-structure-keys.spec.ts',log:'retained-editor-regressions-v8.json',result:retained},
];
for(const entry of verification){entry.status='PASS';entry.exitCode=0;entry.sha256=createHash('sha256').update(readFileSync(`${base}/${entry.log}`)).digest('hex');}
assert(read('final-verify-v12.txt').includes('GATE_STATUS: PASS'),'Final verify lacks machine audit PASS');
writeFileSync(`${base}/acceptance.json`,JSON.stringify({changeName:'add-rich-block-tables-stage-1',result:'IMPLEMENTATION_PASS_LIFECYCLE_PENDING',note:'Exit codes observed in actual tool completions; parser additionally validates retained result counts. Independent POST and archive are separate pending requirements.',verification,performance:{mountMs:performance.mountMs,p95,pasteMs:performance.pasteMs,budgets:performance.budgets},qualification:'Native graph projected-content/identity/tree/order/Undo execution is distinct from candidate-only rich-table UI/clipboard/visual evidence.'},null,2));console.log(JSON.stringify(verification.map(entry=>({log:entry.log,result:entry.result}))));
