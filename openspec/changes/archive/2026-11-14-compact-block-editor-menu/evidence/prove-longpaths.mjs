import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir='openspec/changes/compact-block-editor-menu/evidence',baseline=JSON.parse(readFileSync(dir+'/inherited-dirty-baseline.json','utf8')),scope=JSON.parse(readFileSync(dir+'/scope-r3.json','utf8'));
const anchor='openspec/changes/archive/2026-11-13-add-rich-block-tables-stage-2/evidence/archive-relocation.json';
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
if(hash(anchor)!==baseline[anchor])throw Error('Relocation provenance differs from frozen baseline');
const relocation=JSON.parse(readFileSync(anchor,'utf8'));
const own=[...scope.production,...scope.tests,...scope.process],allowed=p=>own.some(s=>s.endsWith('/**')?p.startsWith(s.slice(0,-2)):p===s);
const git=args=>execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
const files=[...new Set([git(['diff','--name-only','-z','HEAD','--']),git(['ls-files','--others','--exclude-standard','-z'])].flatMap(s=>s.split('\0').filter(Boolean)))];
const extra=files.filter(p=>!Object.hasOwn(baseline,p)&&!allowed(p)).sort();
if(extra.length!==23)throw Error('Unexpected long-path accounting count: '+extra.length);
const entries={},provenanceKeys={};
for(const path of extra){if(!path.startsWith(relocation.newRoot+'/'))throw Error('Outside prior archive: '+path);const original=relocation.oldRoot+path.slice(relocation.newRoot.length),expected=relocation.immutableFiles[original];if(!expected||hash(path)!==expected)throw Error('Unproven inherited artifact: '+path);entries[path]=expected;provenanceKeys[path]=original;}
const result={kind:'proven-inherited-supplement; recorded during current phase, not a replacement baseline',reason:'Initial Git enumeration omitted Windows long paths; no original baseline or historical report is rewritten',anchor,anchorSHA256:baseline[anchor],count:extra.length,entries,provenanceKeys,editAuthorization:false};
const target=dir+'/inherited-longpaths.json';if(existsSync(target))throw Error('Supplement already frozen');writeFileSync(target,JSON.stringify(result,null,2)+'\n');
const control='docs/phase-control/CURRENT_PHASE.md';writeFileSync(control,readFileSync(control,'utf8')+'\n# Proven inherited long paths, accounting only; anchored supplement evidence/inherited-longpaths.json.\n'+extra.map(p=>'- '+p).join('\n')+'\n');
console.log(JSON.stringify({provenInherited:extra.length,anchorSHA256:baseline[anchor],implementationScopeChanged:false}));
