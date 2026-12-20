import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir='openspec/changes/compact-block-editor-menu/evidence',baseline=JSON.parse(readFileSync(dir+'/inherited-dirty-baseline.json','utf8')),scope=JSON.parse(readFileSync(dir+'/scope-r3.json','utf8'));
const authorized=[...scope.production,...scope.tests,...scope.process],allowed=p=>authorized.some(s=>s.endsWith('/**')?p.startsWith(s.slice(0,-2)):p===s);
const hash=p=>existsSync(p)?createHash('sha256').update(readFileSync(p)).digest('hex'):null;
const supplement=JSON.parse(readFileSync(dir+'/inherited-longpaths.json','utf8'));
if(hash(supplement.anchor)!==baseline[supplement.anchor]||supplement.anchorSHA256!==baseline[supplement.anchor])throw Error('Long-path provenance is stale');
const relocation=JSON.parse(readFileSync(supplement.anchor,'utf8'));
for(const[p,h]of Object.entries(supplement.entries)){
 if(!p.startsWith(relocation.newRoot+'/'))throw Error('Supplement outside inherited archive: '+p);
 const original=relocation.oldRoot+p.slice(relocation.newRoot.length);
 if(supplement.provenanceKeys[p]!==original||relocation.immutableFiles[original]!==h)throw Error('Unproven supplement path: '+p);
}
const inherited={...baseline,...supplement.entries};
const inheritedDrift=Object.entries(inherited).filter(([p,h])=>!allowed(p)&&hash(p)!==h).map(([p])=>p);
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
const files=[...new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))];
const outside=files.filter(p=>!Object.hasOwn(inherited,p)&&!allowed(p));
const result={originalInheritedFiles:Object.keys(baseline).length,provenLongPaths:Object.keys(supplement.entries).length,inheritedFiles:Object.keys(inherited).length,gitLongPaths:true,inheritedDrift,outside,sha256:Object.fromEntries([...scope.production,...scope.tests].filter(existsSync).map(p=>[p,hash(p)]))};
writeFileSync(dir+'/integrity-complete.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({inheritedFiles:result.inheritedFiles,provenLongPaths:result.provenLongPaths,inheritedDrift,outside}));if(inheritedDrift.length||outside.length)process.exitCode=1;
