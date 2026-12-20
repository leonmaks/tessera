const fs=require('node:fs'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root='openspec/changes/fix-table-sort-paint-budget/evidence',req=createRequire(fs.realpathSync('E:/Users/NVISEN/AppData/Roaming/npm/node_modules/@fission-ai/openspec/package.json')),yaml=req('yaml');
const name='prosemirror-view',version='1.42.6',id=name+'@'+version,patchPath='patches/'+id+'.patch';
function validate(before,after){
 assert.equal(before.patchedDependencies,undefined);assert.deepEqual(Object.keys(after.patchedDependencies??{}),[id]);const patch=after.patchedDependencies[id];assert.deepEqual(Object.keys(patch).sort(),['hash','path']);assert.equal(patch.path,patchPath);assert(typeof patch.hash==='string'&&patch.hash.length>0&&!/[()\s]/.test(patch.hash));
 const expected=structuredClone(before),suffix='(patch_hash='+patch.hash+')';expected.patchedDependencies={[id]:{hash:patch.hash,path:patchPath}};
 assert(Object.hasOwn(expected.packages,id));assert(Object.hasOwn(expected.snapshots,id));
 const originalSnapshot=expected.snapshots[id];delete expected.snapshots[id];expected.snapshots[id+suffix]=originalSnapshot;let references=0;
 for(const snapshot of Object.values(expected.snapshots))for(const section of ['dependencies','optionalDependencies']){
  const dependencies=snapshot[section];if(dependencies&&Object.hasOwn(dependencies,name)){assert.equal(dependencies[name],version,'Unsupported original target reference');dependencies[name]=version+suffix;references++;}
 }
 for(const importer of Object.values(expected.importers??{}))for(const section of ['dependencies','devDependencies','optionalDependencies']){
  const dependencies=importer[section];if(dependencies&&Object.hasOwn(dependencies,name)){assert.equal(dependencies[name].version,version);dependencies[name].version=version+suffix;references++;}
 }
 assert(references>0,'No original target inbound reference');
 // Package metadata, integrity, unrelated names/values and every other field are copied verbatim.
 assert.deepEqual(after,expected,'Lock must equal frozen input plus only approved target patch registration/key/reference edges');
 return{patch,references};
}
if(process.argv.includes('--self-test')){
 const before={lockfileVersion:'9.0',packages:{[id]:{resolution:{integrity:'original'}},'other@1.0.0':{resolution:{integrity:'other-original'}}},snapshots:{[id]:{},'other@1.0.0':{dependencies:{[name]:version,unrelated:'1.0.0'}}},importers:{ui:{dependencies:{[name]:{specifier:'^'+version,version}}}}},after=structuredClone(before);
 after.patchedDependencies={[id]:{path:patchPath,hash:'test'}};after.snapshots[id+'(patch_hash=test)']=after.snapshots[id];delete after.snapshots[id];after.snapshots['other@1.0.0'].dependencies[name]=version+'(patch_hash=test)';after.importers.ui.dependencies[name].version=version+'(patch_hash=test)';validate(before,after);
 const reject=mutate=>{const value=structuredClone(after);mutate(value);assert.throws(()=>validate(before,value));};
 reject(v=>{v.packages[id].resolution.integrity='original(patch_hash=evil)';});
 reject(v=>{v.snapshots['other@1.0.0(patch_hash=test)']=v.snapshots['other@1.0.0'];delete v.snapshots['other@1.0.0'];});
 reject(v=>{v.snapshots['other@1.0.0'].dependencies.unrelated='1.0.0(patch_hash=test)';});
 reject(v=>{v.snapshots['other@1.0.0'].dependencies[name]=version+'(patch_hash=other)';});
 reject(v=>{v.patchedDependencies[id].hash='other';});
 reject(v=>{v.importers.ui.dependencies[name].version='1.42.7(patch_hash=test)';});
 reject(v=>{v.packages[id].resolution.integrity='tampered';});
 reject(v=>{v.packages.extra={};});
 console.log(JSON.stringify({status:'PASS',kind:'Positive exact expected-lock guard',validCases:1,negativeCases:8,checks:['integrity suffix','unrelated snapshot suffix','unrelated dependency suffix','mismatched reference hash','mismatched registration hash','version','integrity','package set']}));
}else{
 const before=yaml.parse(fs.readFileSync(root+'/row-dom-before/pnpm-lock.yaml','utf8')),after=yaml.parse(fs.readFileSync('pnpm-lock.yaml','utf8')),result=validate(before,after);
 console.log(JSON.stringify({status:'PASS',kind:'Entire lock equals frozen data plus only exact approved target patch edges',...result,packages:Object.keys(before.packages).length,snapshots:Object.keys(before.snapshots).length,parser:req.resolve('yaml')}));
}
