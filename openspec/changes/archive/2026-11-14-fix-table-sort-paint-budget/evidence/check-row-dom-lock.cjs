const fs=require('node:fs'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root='openspec/changes/fix-table-sort-paint-budget/evidence',req=createRequire(fs.realpathSync('E:/Users/NVISEN/AppData/Roaming/npm/node_modules/@fission-ai/openspec/package.json')),yaml=req('yaml');
function normalize(value){
 if(typeof value==='string')return value.replace(/\(patch_hash=[^)]+\)/g,'');
 if(Array.isArray(value))return value.map(normalize);
 if(value&&typeof value==='object'){const out={};for(const[key,v]of Object.entries(value)){const normalized=normalize(key);assert(!Object.hasOwn(out,normalized),'Unexpected normalized-key collision');out[normalized]=normalize(v);}return out;}
 return value;
}
function validate(before,after){
 assert.deepEqual(Object.keys(after.patchedDependencies??{}),['prosemirror-view@1.42.6']);const patch=after.patchedDependencies['prosemirror-view@1.42.6'];assert.equal(patch.path,'patches/prosemirror-view@1.42.6.patch');assert(typeof patch.hash==='string'&&patch.hash.length>0);
 const{patchedDependencies:oldPatch,...oldRest}=before,{patchedDependencies:newPatch,...newRest}=after;assert.equal(oldPatch,undefined);
 assert.deepEqual(normalize(newRest),normalize(oldRest),'Only patch metadata/reference suffixes may change; versions, integrity and all other lock data must remain identical');return patch;
}
if(process.argv.includes('--self-test')){
 const before={lockfileVersion:'9.0',packages:{'prosemirror-view@1.42.6':{resolution:{integrity:'original'}}},snapshots:{'prosemirror-view@1.42.6':{}},importers:{ui:{dependencies:{view:{version:'1.42.6'}}}}},after=structuredClone(before);after.patchedDependencies={'prosemirror-view@1.42.6':{path:'patches/prosemirror-view@1.42.6.patch',hash:'test'}};after.snapshots={'prosemirror-view@1.42.6(patch_hash=test)':{}};after.importers.ui.dependencies.view.version='1.42.6(patch_hash=test)';validate(before,after);
 const version=structuredClone(after);version.importers.ui.dependencies.view.version='1.42.7(patch_hash=test)';assert.throws(()=>validate(before,version));const integrity=structuredClone(after);integrity.packages['prosemirror-view@1.42.6'].resolution.integrity='tampered';assert.throws(()=>validate(before,integrity));const extra=structuredClone(after);extra.packages.other={};assert.throws(()=>validate(before,extra));
 console.log(JSON.stringify({status:'PASS',kind:'Lock guard self-test: exact patch accepted; version, integrity and package-set tampering rejected'}));
}else{
 const before=yaml.parse(fs.readFileSync(root+'/row-dom-before/pnpm-lock.yaml','utf8')),after=yaml.parse(fs.readFileSync('pnpm-lock.yaml','utf8')),patch=validate(before,after);
 console.log(JSON.stringify({status:'PASS',kind:'All original lock data identical after removing only approved patch reference suffixes',patch,packages:Object.keys(before.packages).length,snapshots:Object.keys(before.snapshots).length,parser:req.resolve('yaml')}));
}
