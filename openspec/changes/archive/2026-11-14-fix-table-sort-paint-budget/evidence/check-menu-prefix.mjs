import fs from 'node:fs';import assert from 'node:assert/strict';
const e='openspec/changes/fix-table-sort-paint-budget/evidence',plan=JSON.parse(fs.readFileSync(e+'/menu-prefix.json','utf8')),report=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const found=[];function walk(suites){for(const suite of suites){for(const spec of suite.specs??[])found.push({title:spec.title,file:spec.file});walk(suite.suites??[]);}}walk(report.suites);
assert.deepEqual(found,plan.prefix);assert.equal(report.config.workers,1);assert(report.config.projects.every(p=>p.retries===0));console.log('PASS exact original ordered prefix19');
