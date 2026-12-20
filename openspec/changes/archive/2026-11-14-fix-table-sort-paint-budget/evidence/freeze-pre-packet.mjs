import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root='openspec/changes/fix-table-sort-paint-budget',e=root+'/evidence',destination=e+'/pre-frozen';
if(fs.existsSync(destination))throw Error('PRE packet already frozen');fs.mkdirSync(destination);
const files=[root+'/.openspec.yaml',...['proposal.md','design.md','tasks.md'].map(n=>root+'/'+n),'docs/phase-control/CURRENT_PHASE.md','packages/editor-ui/src/rich-table-selection.ts','docs/ARCHITECTURE.md'];
const fingerprints={};
for(const source of files){const file=destination+'/'+source.replaceAll('/','__');fs.writeFileSync(file,fs.readFileSync(source),{flag:'wx'});fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
for(const name of ['scope.json','acceptance.json','ui-inventory.json','repair-scope.md','run-acceptance.ps1','check-integrity.mjs','inherited-baseline.json','baseline-receipt.json','integrity-before.json','pre-final-strict.log','projection-identity-before.json','probe-projection-identity.ts','proposed-remember-canonical.txt','proposed-sort-projection.test.ts','proposed-sort-projection.json','proposed-sort-projection.feature','proposed-sort-projection.steps.ts','profile-v2-findings.md','isolation-v1-review-permit.md','profile-v2/receipt.json','profile-v2/observation.json','profile-v2/render-boundary.json','isolation-v1/receipt.json','isolation-v1/observation.json','isolation-v1/analysis.json','isolation-v1/render-boundary.json']){const file=e+'/'+name;fingerprints[file]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
fs.writeFileSync(e+'/pre-packet.json',JSON.stringify({created:new Date().toISOString(),kind:'Immutable PRE inputs; later task/control state updates do not rewrite these reviewed snapshots',reviewedArtifacts:fingerprints},null,2)+'\n',{flag:'wx'});console.log('Frozen PRE artifacts: '+Object.keys(fingerprints).length);
