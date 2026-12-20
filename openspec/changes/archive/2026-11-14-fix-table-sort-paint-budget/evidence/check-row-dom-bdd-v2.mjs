import fs from 'node:fs';import assert from 'node:assert/strict';
const args=process.argv.slice(2),self=args[0]==='--self-test',[reportFile,logFile]=self?args.slice(1):args;
const report=JSON.parse(fs.readFileSync(reportFile,'utf8').replace(/^\uFEFF/,'')),log=fs.readFileSync(logFile,'utf8');
const expected=new Map([
 ['Sorting and undo retain complete existing row DOM',['RDP: a rich table with headers and sixteen distinct mixed-content data rows','RDP: the user alternates eight stable sorts and undoes the last sort','RDP: unchanged rows move intact without rewriting or recreating cell content']],
 ['Arbitrary permutations do not suppress real edits',['RDP: the permanent seeded permutation corpus','RDP: twenty complete row permutations are followed by a duplicate replacement and text edit','RDP: permutations retain row DOM and native reconciliation publishes and undoes the real edit']],
]);
function validate(data,stdout){
 assert(Array.isArray(data));assert.equal(data.length,1);assert.equal(data[0].uri.replaceAll('\\','/'),'tests/bdd/features/table-row-dom-permutation.feature');const scenarios=data[0].elements.filter(s=>s.type==='scenario');assert.deepEqual(scenarios.map(s=>s.name).sort(),[...expected.keys()].sort());
 for(const scenario of scenarios){
  assert.equal(scenario.steps.length,4);const visible=scenario.steps.filter(s=>s.hidden!==true),hidden=scenario.steps.filter(s=>s.hidden===true);
  assert.deepEqual(visible.map(s=>s.name),expected.get(scenario.name));assert.deepEqual(visible.map(s=>s.keyword.trim()),['Given','When','Then']);assert.equal(hidden.length,1);assert.equal(hidden[0].keyword.trim(),'Before');
  for(const step of [...scenario.steps,...scenario.before??[],...scenario.after??[]])assert.equal(step.result?.status,'passed',scenario.name+' / '+(step.name??step.keyword));
 }
 const lines=stdout.split(/\r?\n/).map(s=>s.trim());for(const text of ['8 hooks (8 passed)','2 scenarios (2 passed)','8 steps (8 passed)'])assert(lines.includes(text),'Missing exact successful runtime summary '+text);
 return{status:'PASS',scenarios:2,behaviorSteps:6,hiddenBeforeSteps:2,runtimeHooks:8,reportedRuntimeSteps:8,allPassed:true};
}
if(self){
 validate(report,log);const reject=change=>{const value=structuredClone(report);change(value);assert.throws(()=>validate(value,log));};
 reject(v=>{v[0].elements[0].steps[0].result.status='failed';});reject(v=>{v[0].elements[0].steps[1].result.status='skipped';});reject(v=>{v[0].elements[0].steps.pop();});reject(v=>{v[0].elements.push(structuredClone(v[0].elements[0]));});reject(v=>{v[0].elements[0].steps[1].name='Other behavior';});assert.throws(()=>validate(report,log.replace('8 hooks (8 passed)','8 hooks (7 passed, 1 failed)')));
 console.log(JSON.stringify({status:'PASS',validCases:1,negativeCases:6,kind:'Pinned Cucumber hidden-hook format; all behavioral steps and runtime hook totals retained'}));
}else console.log(JSON.stringify(validate(report,log)));
