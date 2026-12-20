import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root='openspec/changes/fix-table-sort-paint-budget',e=root+'/evidence',destination=e+'/pre-frozen-r2';
if(fs.existsSync(destination))throw Error('R2 packet already exists');fs.mkdirSync(destination);
const previous=JSON.parse(fs.readFileSync(e+'/pre-packet.json','utf8')),fingerprints={...previous.reviewedArtifacts};
for(const source of [root+'/.openspec.yaml',...['proposal.md','design.md','tasks.md'].map(n=>root+'/'+n),'docs/phase-control/CURRENT_PHASE.md','packages/editor-ui/src/rich-table-selection.ts','docs/ARCHITECTURE.md']){const file=destination+'/'+source.replaceAll('/','__');fs.writeFileSync(file,fs.readFileSync(source),{flag:'wx'});fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
for(const name of ['acceptance-r2.json','repair-scope-r2.md','run-acceptance-r2.ps1','check-ui-union-r2.mjs','pre-review-r1.json','pre-r1-followup.md','pre-r2-strict.log']){const file=e+'/'+name;fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
fs.writeFileSync(e+'/pre-r2-packet.json',JSON.stringify({created:new Date().toISOString(),kind:'R2 retains all R1 frozen inputs; R2 planning supersedes only acceptance partition/formatter metadata',reviewedArtifacts:fingerprints},null,2)+'\n',{flag:'wx'});console.log('R2 frozen artifacts: '+Object.keys(fingerprints).length);
