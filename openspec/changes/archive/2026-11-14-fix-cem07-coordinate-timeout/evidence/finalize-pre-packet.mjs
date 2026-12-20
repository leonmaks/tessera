import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';
const root='openspec/changes/fix-cem07-coordinate-timeout',e=root+'/evidence';
const packet=JSON.parse(readFileSync(e+'/pre-review-inputs.json','utf8'));
mkdirSync(e+'/planning-pre',{recursive:true});
for(const name of['proposal.md','design.md','tasks.md','.openspec.yaml']){
 const bytes=readFileSync(root+'/'+name);writeFileSync(e+'/planning-pre/'+name,bytes);
 const digest=createHash('sha256').update(bytes).digest('hex');delete packet.artifactSHA256[root+'/'+name];packet.artifactSHA256[e+'/planning-pre/'+name]=digest;
}
for(const name of['integrity-before.json','pre-openspec.log','pre-audit.log','proposed-table-toolbar-keyboard-race.ts'])packet.artifactSHA256[e+'/'+name]=createHash('sha256').update(readFileSync(e+'/'+name)).digest('hex');
packet.planningSnapshots='Live planning matches frozen planning-pre snapshots at PRE; task checkboxes may advance only at actual lifecycle transitions.';
writeFileSync(e+'/pre-review-inputs.json',JSON.stringify(packet,null,2)+'\n');console.log('Final PRE packet '+Object.keys(packet.artifactSHA256).length+' artifacts');
