import assert from'node:assert/strict';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';
const root='openspec/changes/fix-cem07-coordinate-timeout',e=root+'/evidence',proof=JSON.parse(readFileSync(e+'/proposed-repair-proof.json','utf8')),red=readFileSync(e+'/proposed-coordinate-red.ts','utf8'),green=readFileSync(e+'/proposed-coordinate-green.ts','utf8'),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(JSON.parse(readFileSync(e+'/permanent-red-analysis.json','utf8')).status,'EXPECTED_RED');
assert.equal(hash(readFileSync('tests/unit/table-view-coordinate-options.test.ts')),proof.redSHA256);
assert.equal(hash(green),proof.greenSHA256);assert.equal(green.replace(proof.soleRedToGreenInsertion,''),red);
writeFileSync('tests/unit/table-view-coordinate-options.test.ts',green);
const tasks=readFileSync(root+'/tasks.md','utf8');assert(tasks.includes('- [ ] 2.1 '));writeFileSync(root+'/tasks.md',tasks.replace('- [ ] 2.1 ','- [x] 2.1 '));
writeFileSync(e+'/installed-green.json',JSON.stringify({status:'INSTALLED_REVIEWED_FIX',installedAt:new Date().toISOString(),sourceSHA256:hash(green),soleDelta:proof.soleRedToGreenInsertion,productionChanges:0,greenNotYetClaimed:true},null,2)+'\n');console.log('Only the two reviewed readiness assertions inserted.');
