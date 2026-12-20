import{readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync}from'node:fs';import{dirname}from'node:path';import{createHash}from'node:crypto';
const root='openspec/changes/compact-block-editor-menu/evidence',target=root+'/implementation-freeze-r10.json';if(existsSync(target))throw Error('Implementation freeze exists');
const scope=JSON.parse(readFileSync(root+'/scope-r10.json','utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),files={};
for(const p of [...scope.production,...scope.tests]){if(!existsSync(p))continue;const snapshot=root+'/implementation-r10/'+p;mkdirSync(dirname(snapshot),{recursive:true});copyFileSync(p,snapshot);files[p]={sha256:hash(p),snapshot};}
writeFileSync(target,JSON.stringify({productionFrozen:true,date:new Date().toISOString(),files},null,2)+'\n');console.log(JSON.stringify({frozenFiles:Object.keys(files).length}));
