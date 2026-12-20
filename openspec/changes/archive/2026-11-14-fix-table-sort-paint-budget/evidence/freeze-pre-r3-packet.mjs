import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root='openspec/changes/fix-table-sort-paint-budget',e=root+'/evidence',destination=e+'/pre-frozen-r3';
if(fs.existsSync(destination))throw Error('R3 packet already exists');fs.mkdirSync(destination);
const previous=JSON.parse(fs.readFileSync(e+'/pre-r2-packet.json','utf8')),fingerprints={...previous.reviewedArtifacts};
for(const source of [root+'/.openspec.yaml',...['proposal.md','design.md','tasks.md'].map(n=>root+'/'+n),'docs/phase-control/CURRENT_PHASE.md','packages/editor-ui/src/rich-table-selection.ts','docs/ARCHITECTURE.md']){const file=destination+'/'+source.replaceAll('/','__');fs.writeFileSync(file,fs.readFileSync(source),{flag:'wx'});fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
for(const name of ['repair-scope-r3.md','run-acceptance-r3.ps1','check-bdd-report.mjs','pre-r3-strict.log']){const file=e+'/'+name;fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
fs.writeFileSync(e+'/pre-r3-packet.json',JSON.stringify({created:new Date().toISOString(),kind:'Final R3 plan; earlier frozen inputs retained, only R3 launcher authorized subject to fresh PRE',reviewedArtifacts:fingerprints},null,2)+'\n',{flag:'wx'});console.log('R3 frozen artifacts: '+Object.keys(fingerprints).length);
