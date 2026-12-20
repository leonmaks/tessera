import {readFileSync,writeFileSync} from 'node:fs';
const base='openspec/changes/add-rich-block-tables-stage-2';
const[record,...keys]=process.argv.slice(2),apply=JSON.parse(readFileSync(`${base}/evidence/${record}`,'utf8'));let source=readFileSync(`${base}/tasks.md`,'utf8');
for(const key of keys){const candidates=apply.tasks.filter(t=>t.description.startsWith(key+' '));if(candidates.length!==1||candidates[0].done)throw Error(`Invalid checkpoint ${key}`);const task=candidates[0],expected='- [ ] '+task.description;if(source.split(expected).length!==2)throw Error(`Task source changed ${key}`);source=source.replace(expected,'- [x] '+task.description);}
writeFileSync(`${base}/tasks.md`,source);console.log(`Completed exact tasks: ${keys.join(', ')}`);
