import {readdir,stat,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='C:/Users/NVISEN/AppData/Local/Temp',results=[];
for(const entry of await readdir(root,{withFileTypes:true})){
 if(!entry.isDirectory()||!entry.name.startsWith('tessera-pj-ui-bdd-'))continue;
 const directory=root+'/'+entry.name,meta=await stat(directory);
 if(meta.birthtimeMs<Date.parse('2026-11-14T00:52:00Z')||meta.birthtimeMs>Date.parse('2026-11-14T00:55:48Z'))continue;
 const files=[];let matches=false;
 for(const file of await readdir(directory)){const bytes=await readFile(directory+'/'+file);const containsFixture=bytes.includes(Buffer.from('Coordinate options regression'));matches ||= containsFixture;files.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),containsFixture});}
 results.push({directory,created:meta.birthtime.toISOString(),matches,files});
}
await writeFile('openspec/changes/fix-cem07-coordinate-timeout/evidence/historical-graph-inventory.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results.filter(entry=>entry.matches),null,2));console.log('Candidate directories inspected: '+results.length);
