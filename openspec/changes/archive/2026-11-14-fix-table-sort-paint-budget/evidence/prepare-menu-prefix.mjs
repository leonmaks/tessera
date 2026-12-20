import fs from 'node:fs';
const e='openspec/changes/fix-table-sort-paint-budget/evidence';
const report=JSON.parse(fs.readFileSync(e+'/acceptance-remaining/original88-report.json','utf8'));
const all=[];function walk(suites){for(const suite of suites){for(const spec of suite.specs??[])all.push({title:spec.title,file:spec.file});walk(suite.suites??[]);}}walk(report.suites);
if(all.length!==88)throw Error('Wrong original collection');const prefix=all.slice(0,19);
if(!prefix.at(-1).title.includes('pressing the menu row itself'))throw Error('Wrong prefix boundary');
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const value={kind:'diagnostic-only',source:'acceptance-remaining/original88-report.json',prefix,files:['tests/e2e/compact-editor-menu.spec.ts','tests/e2e/editor-menu.spec.ts'],grep:'(?:'+prefix.map(x=>escape(x.title)).join('|')+')$'};
fs.writeFileSync(e+'/menu-prefix.json',JSON.stringify(value,null,2)+'\n',{flag:'wx'});console.log(prefix.length);
