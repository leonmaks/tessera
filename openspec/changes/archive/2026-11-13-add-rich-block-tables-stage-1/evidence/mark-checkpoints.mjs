import {readFileSync,writeFileSync} from 'node:fs';
const base='openspec/changes/add-rich-block-tables-stage-1',apply=JSON.parse(readFileSync(`${base}/evidence/apply-before-checkpoints.json`,'utf8'));
const completed=new Set(['2.2','3.1','3.3','3.4','4.1','4.2','4.3','5.1','5.2','6.1','6.2','6.3','7.1','7.2','7.3','7.4','8.1','8.2','9.1','9.2','9.3']);
let tasks=readFileSync(`${base}/tasks.md`,'utf8');let changed=0;
for(const task of apply.tasks){const key=task.description.split(' ')[0];if(!completed.has(key)||task.done)continue;const expected='- [ ] '+task.description;if(tasks.split(expected).length!==2)throw Error(`Task source mismatch ${key}`);tasks=tasks.replace(expected,'- [x] '+task.description);changed++;}
writeFileSync(`${base}/tasks.md`,tasks);console.log(`Marked ${changed} fully implemented and focused-verified checkpoints. Final acceptance/BDD/lifecycle remain pending.`);
