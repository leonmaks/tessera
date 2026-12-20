import assert from'node:assert/strict';import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';import path from'node:path';
const root='openspec/changes/fix-cem07-coordinate-timeout',e=root+'/evidence',json=name=>JSON.parse(readFileSync(e+'/'+name,'utf8')),result=json('focused-green.json');
assert.equal(result.numPassedTests,2);assert.equal(result.numFailedTests,0);assert.equal(result.numPendingTests,0);
assert.deepEqual(result.testResults.flatMap(file=>file.assertionResults.map(test=>[test.fullName,test.status])).sort(),[['CEM07 personal-view numeric choices retain values after sort and update for growth and shrink of both axes','passed'],['CEM10 delayed keyboard menu opening cannot race a pointer toggle during CEM07','passed']].sort());
const scope=json('scope.json'),files={};for(const file of scope.tests){const bytes=readFileSync(file),snapshot=e+'/repair-snapshots/'+file;mkdirSync(path.dirname(snapshot),{recursive:true});writeFileSync(snapshot,bytes);files[file]={sha256:createHash('sha256').update(bytes).digest('hex'),snapshot};}
assert.equal(files['tests/unit/table-view-coordinate-options.test.ts'].sha256,json('proposed-repair-proof.json').greenSHA256);
writeFileSync(e+'/repair-freeze.json',JSON.stringify({frozenAt:new Date().toISOString(),productionChanges:0,files},null,2)+'\n');
writeFileSync(e+'/focused-green-receipt.json',JSON.stringify({command:'pnpm test tests/unit/table-view-coordinate-options.test.ts --maxWorkers=1 --reporter=verbose --reporter=json --outputFile='+e+'/focused-green.json',status:'PASS',exitCode:0,tests:2,pending:0,debug:false,tracing:false,originalTimeout:30000},null,2)+'\n');
const tasks=readFileSync(root+'/tasks.md','utf8');assert(tasks.includes('- [ ] 2.2 '));writeFileSync(root+'/tasks.md',tasks.replace('- [ ] 2.2 ','- [x] 2.2 '));
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');assert(control.includes('PHASE_STATUS: IMPLEMENTATION'));writeFileSync('docs/phase-control/CURRENT_PHASE.md',control.replace('PHASE_STATUS: IMPLEMENTATION','PHASE_STATUS: VERIFICATION'));
console.log('Two normal focused cases passed; five sources frozen; verification state entered.');
