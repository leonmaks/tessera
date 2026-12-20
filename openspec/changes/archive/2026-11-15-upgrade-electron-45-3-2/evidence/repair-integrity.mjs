import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const d='openspec/changes/upgrade-electron-45-3-2/evidence/';
const baseline=JSON.parse(readFileSync(d+'inherited.json','utf8'));
const old='restore:()=>{window.fetch=original;}',replacement='restore(){window.fetch=original;}';
const files=['rich-block-table-views.spec.ts','rich-block-tables.spec.ts'];
for(const name of files){
 const p='tests/desktop/'+name,bytes=readFileSync(d+'before-'+name),snapshot=bytes.toString('utf8');
 if(createHash('sha256').update(bytes).digest('hex')!==baseline.files[p])throw new Error('Original test capture does not match frozen baseline: '+p);
 if(snapshot.split(old).length!==2||readFileSync(p,'utf8')!==snapshot.replace(old,replacement))throw new Error('Test repair differs from exact reviewed replacement: '+p);
}
const result=spawnSync(process.execPath,[d+'integrity.mjs'],{encoding:'utf8',maxBuffer:32*1024*1024});
const output=result.stdout+result.stderr;
const expected=[...files.map(name=>'Inherited change: tests/desktop/'+name),'Unexpected new path: tests/unit/desktop-content-gate.test.ts'];
if(result.status!==1||expected.some(line=>!output.includes(line)))throw new Error('Expected exact original audit findings missing: '+output);
const findings=output.split('\n').map(line=>line.replace(/^Error: /,'').trim()).filter(line=>/^(Inherited change:|Unexpected new path:|HEAD changed)/.test(line));
if(findings.length!==3||findings.some(line=>!expected.includes(line)))throw new Error('Unrelated inherited drift: '+output);
console.log('Repair integrity PASS: original70140-path audit has only three explicitly reviewed test changes; exact single replacement per desktop file verified.');
