import fs from'node:fs';import assert from'node:assert/strict';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),actual=read(process.argv[2]),old=read('openspec/changes/fix-table-sort-paint-budget/evidence/acceptance-r5-remaining/input-report.json');
function specs(r){const out=[];function visit(s){out.push(...s.specs??[]);for(const c of s.suites??[])visit(c);}visit(r);return out;}
const list=specs(actual),before=specs(old);assert.equal(list.length,1);assert.equal(before.length,1);assert.equal(list[0].id,before[0].id);assert.equal(list[0].title,before[0].title);assert.equal(actual.config.workers,1);assert(actual.config.projects.every(p=>p.retries===0));assert.equal(list[0].tests.length,1);
const t=list[0].tests[0];assert.equal(t.projectName,before[0].tests[0].projectName);assert.equal(t.results.length,1);assert.equal(t.results[0].retry,0);assert(['passed','failed','timedOut','interrupted'].includes(t.results[0].status));
console.log(JSON.stringify({status:'AUDIT_PASS_NOT_ACCEPTANCE',title:list[0].title,result:t.results[0].status,retry:t.results[0].retry,stats:actual.stats,errors:actual.errors}));
