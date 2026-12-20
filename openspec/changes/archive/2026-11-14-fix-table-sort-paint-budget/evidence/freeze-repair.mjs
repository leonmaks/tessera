import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const e='openspec/changes/fix-table-sort-paint-budget/evidence',scope=JSON.parse(fs.readFileSync(e+'/scope.json','utf8')),root=e+'/repair-source';
if(fs.existsSync(root)||fs.existsSync(e+'/repair-freeze.json'))throw Error('Repair already frozen');
const files={};for(const file of [...scope.production,...scope.documentation,...scope.tests]){const snapshot=root+'/'+file;fs.mkdirSync(path.dirname(snapshot),{recursive:true});const bytes=fs.readFileSync(file);fs.writeFileSync(snapshot,bytes,{flag:'wx'});files[file]={sha256:createHash('sha256').update(bytes).digest('hex'),snapshot};}
fs.writeFileSync(e+'/repair-freeze.json',JSON.stringify({at:new Date().toISOString(),files},null,2)+'\n',{flag:'wx'});console.log('Frozen owned source files: '+Object.keys(files).length);
