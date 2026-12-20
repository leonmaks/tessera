import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='openspec/changes/fix-cem01-navigation-startup',e=root+'/evidence';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const prior=read(e+'/first-navigation-v5/continuation-artifact-manifest.json');
const snapshots=[];
for(const [file,expected] of Object.entries(prior.artifactSHA256)){
  const name=path.posix.basename(file);
  const actualFile=['proposal.md','design.md','tasks.md'].some(n=>file===root+'/'+n)?e+'/before-original-v6/'+name:file;
  assert.equal(hash(actualFile),expected,'Prior artifact preserved: '+file);
  if(actualFile!==file)snapshots.push({original:file,preservedAt:actualFile,sha256:expected});
}
const inherited=read(e+'/original-v9/inherited-integrity.json');
assert.equal(inherited.status,'PASS');
const files=[];
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const file=dir+'/'+ent.name;if(ent.isDirectory())walk(file);else if(ent.isFile())files.push(file);else throw Error('Unexpected artifact type: '+file);}}
walk(root);files.sort();
const manifest=e+'/original-v9/continuation-artifact-manifest.json';
assert(!fs.existsSync(manifest),'Exclusive output');
const result={kind:'Post-original-command investigation preservation; not phase acceptance',at:new Date().toISOString(),files:files.length,bytes:files.reduce((n,f)=>n+fs.statSync(f).size,0),priorArtifactsPreserved:Object.keys(prior.artifactSHA256).length,planningSnapshots:snapshots,inheritedEntries:inherited.inheritedEntries,sourceChanges:0,historicalCause:'UNRESOLVED',phaseAcceptance:false,nextPhaseAllowed:false,artifactSHA256:Object.fromEntries(files.map(f=>[f,hash(f)]))};
fs.writeFileSync(manifest,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({files:result.files,bytes:result.bytes,priorPreserved:result.priorArtifactsPreserved,inheritedEntries:result.inheritedEntries,sourceChanges:0,phaseAcceptance:false}));
