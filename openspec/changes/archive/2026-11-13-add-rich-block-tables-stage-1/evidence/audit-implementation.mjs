import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='openspec/changes/add-rich-block-tables-stage-1/evidence',hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const control=readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');
const entries=control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].split(/\r?\n/).filter(line=>line.startsWith('- ')).map(line=>line.slice(2));
const own=path=>entries.some(entry=>entry.endsWith('/**')?path.startsWith(entry.slice(0,-3)+'/'):path===entry)||['docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','docs/ARCHITECTURE.md','openspec/specs/editor-ui/spec.md','openspec/specs/import-export/spec.md'].includes(path)||path.startsWith('openspec/changes/add-rich-block-tables-stage-1/');
const inherited=JSON.parse(readFileSync(`${root}/handoff-v2/inherited-dirty-inventory.json`,'utf8'));
const changed=[];let untouched=0,owned=0;
for(const entry of inherited.entries){if(own(entry.path)){owned++;continue;}const current=existsSync(entry.path);if(current!==entry.exists||current&&hash(entry.path)!==entry.sha256)changed.push(entry.path);else untouched++;}
const original=readFileSync(`${root}/handoff-v2/pre-snapshots/tests/unit/rich-tables.test.ts`,'utf8'),retained=readFileSync('tests/unit/rich-tables.test.ts','utf8').startsWith(original);
if(changed.length||!retained)throw Error(JSON.stringify({unownedInheritedChanges:changed,originalTableTestsRetained:retained}));
const walk=path=>readdirSync(path,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(`${path}/${entry.name}`):[`${path}/${entry.name}`]);
const paths=entries.flatMap(entry=>entry.endsWith('/**')?walk(entry.slice(0,-3)):[entry]),fingerprints=Object.fromEntries(paths.map(path=>{if(!existsSync(path))throw Error(`Missing scope file: ${path}`);return[path,hash(path)];}));
if(process.argv.includes('--check')){
 const frozen=JSON.parse(readFileSync(`${root}/frozen-implementation.json`,'utf8'));for(const[path,sha]of Object.entries(frozen.fingerprints))if(fingerprints[path]!==sha)throw Error(`Implementation changed after freeze: ${path}`);
}else{
 writeFileSync(`${root}/frozen-implementation.json`,JSON.stringify({capturedAt:new Date().toISOString(),baseCommit:inherited.baseCommit,fingerprints},null,2));
 writeFileSync(`${root}/inherited-preservation-audit.json`,JSON.stringify({untouched,owned,unownedInheritedChanges:changed,originalTableTestsRetained:retained,scopeFiles:paths.length},null,2));
}
console.log(JSON.stringify({result:'PASS',scopeFiles:paths.length,unownedInheritedChanges:changed.length,untouchedInherited:untouched,originalTableTestsRetained:retained}));
