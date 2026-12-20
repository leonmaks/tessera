import fs from 'node:fs';import assert from 'node:assert/strict';
const report=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));assert(Array.isArray(report));
const scenarios=report.flatMap(f=>f.elements??[]).filter(e=>e.type==='scenario');
assert.deepEqual(scenarios.map(s=>s.name).sort(),['Sorting and undo retain complete existing row DOM','Arbitrary permutations do not suppress real edits'].sort());
for(const scenario of scenarios){assert.equal(scenario.steps.length,3);for(const step of scenario.steps)assert.equal(step.result?.status,'passed',scenario.name+' / '+step.name);assert(scenario.before?.length>=1);for(const hook of [...scenario.before??[],...scenario.after??[]])assert.equal(hook.result?.status,'passed');}
console.log(JSON.stringify({status:'PASS',scenarios:2,steps:6,allHooksPassed:true,names:scenarios.map(s=>s.name)}));
