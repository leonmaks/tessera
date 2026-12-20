import fs from'node:fs';import assert from'node:assert/strict';
const report=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),scenarios=report.flatMap(f=>f.elements??[]).filter(s=>s.type==='scenario');
assert.deepEqual(scenarios.map(s=>s.name).sort(),['RTS216-ID Retain the complete predicate after delayed identity initialization and reload','RTS216-LEGACY Keep filtering usable when the host does not support workspace identity'].sort());
for(const s of scenarios){assert(s.steps.length>0);for(const item of [...s.steps,...s.before??[],...s.after??[]])assert.equal(item.result?.status,'passed',s.name);}
console.log(JSON.stringify({status:'PASS',scenarios:scenarios.map(s=>s.name)}));
