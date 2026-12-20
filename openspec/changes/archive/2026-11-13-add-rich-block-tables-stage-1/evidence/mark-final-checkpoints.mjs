import {readFileSync,writeFileSync} from 'node:fs';
const base='openspec/changes/add-rich-block-tables-stage-1';
const[record,...keys]=process.argv.slice(2),apply=JSON.parse(readFileSync(`${base}/evidence/${record}`,'utf8'));
let source=readFileSync(`${base}/tasks.md`,'utf8');
for(const key of keys){const matches=apply.tasks.filter(task=>task.description.startsWith(key+' '));if(matches.length!==1)throw Error(`Task lookup ${key}`);const task=matches[0];if(task.done)throw Error(`Already complete ${key}`);const expected='- [ ] '+task.description;if(source.split(expected).length!==2)throw Error(`Source changed ${key}`);source=source.replace(expected,'- [x] '+task.description);}
writeFileSync(`${base}/tasks.md`,source);console.log(`Verified exact source and marked: ${keys.join(', ')}`);
