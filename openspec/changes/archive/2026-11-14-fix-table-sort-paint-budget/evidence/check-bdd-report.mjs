import fs from 'node:fs';
import assert from 'node:assert/strict';
const [file,kind]=process.argv.slice(2),report=JSON.parse(fs.readFileSync(file,'utf8'));
assert(Array.isArray(report));const scenarios=report.flatMap(feature=>feature.elements??[]).filter(element=>element.type==='scenario');assert(scenarios.length>0,'No executed BDD scenario');
for(const scenario of scenarios){assert(scenario.steps?.length>0,scenario.name);for(const step of scenario.steps)assert.equal(step.result?.status,'passed',scenario.name+' / '+step.name);for(const hook of [...scenario.before??[],...scenario.after??[]])assert.equal(hook.result?.status,'passed',scenario.name+' hook');}
const ids=kind==='bdd-predecessor'?['CEM07','CEM10']:kind==='bdd'?['STP01','STP02']:[];
for(const id of ids)assert.equal(scenarios.filter(scenario=>scenario.name.startsWith(id+' ')).length,1,'Missing/duplicate BDD '+id);
if(kind==='bdd-compat')assert.deepEqual(scenarios.map(scenario=>scenario.name).sort(),['RES01-01 Insert between existing paragraphs','RES04-01 Choose style from the existing menu','RES04-01 Existing heading shortcuts share current-row formatting','RTY07 Keyboard confirmation cancellation and caret continuity','RVN07 Modified key and toolbar ownership are retained'].sort());if(kind==='bdd-predecessor')assert.equal(scenarios.length,2);
console.log(JSON.stringify({status:'PASS',kind,scenarios:scenarios.length,names:scenarios.map(scenario=>scenario.name)}));
