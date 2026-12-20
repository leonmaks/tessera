const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {splitFormatDescriptor}=require(path.join(path.dirname(require.resolve('@cucumber/cucumber')),'configuration/split_format_descriptor.js'));
const source=fs.readFileSync(path.join(__dirname,'run-original-v8.ps1'),'utf8');
const matches=[...source.matchAll(/'json:([^']+)'/g)];assert.equal(matches.length,1);
const descriptor='json:'+matches[0][1];
assert.deepEqual(splitFormatDescriptor(descriptor),['json','openspec/changes/fix-cem01-navigation-startup/evidence/original-v8/bdd.json']);
assert.throws(()=>splitFormatDescriptor('json:E:\\invalid\\bdd.json'));
console.log(JSON.stringify({status:'FORMATTER_PREFLIGHT_PASS',descriptor,scenariosExecuted:0,browserExecuted:false}));
