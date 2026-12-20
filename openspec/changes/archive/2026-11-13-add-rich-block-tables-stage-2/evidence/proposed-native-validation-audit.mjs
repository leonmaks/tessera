import {readFileSync,existsSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/add-rich-block-tables-stage-2/evidence',json=p=>JSON.parse(readFileSync(p,'utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const control=readFileSync(`${base}/handoff/proposed-control.md`,'utf8'),scope=control.split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].split(/\r?\n/).filter(l=>l.startsWith('- ')).map(l=>l.slice(2));
const extension=json(`${base}/approved-native-validation-scope.json`),approval=json(`${base}/pre-native-validation-review.json`),manifestPath=`${base}/native-validation-repair-manifest.json`,manifest=json(manifestPath);
if(approval.gateStatus!=='PASS'||approval.reviewType!=='PRE_NATIVE_VALIDATION_REPAIR'||approval.reviewedArtifacts[manifestPath]!==hash(manifestPath)||manifest.inputs[`${base}/proposed-native-validation-scope.json`].sha256!==hash(`${base}/approved-native-validation-scope.json`))throw Error('Unapproved scope extension');
const initial=json(`${base}/handoff/inherited-dirty-inventory.json`);for(const promoted of extension.promotedInherited){const original=initial.entries.find(e=>e.path===promoted.path);if(!original?.exists||original.sha256!==promoted.originalSHA256||hash(promoted.originalSnapshot)!==original.sha256)throw Error('Promoted dependency original was not preserved');}scope.push(...extension.additionalPaths);
const processPaths=['docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','docs/ARCHITECTURE.md','openspec/specs/editor-ui/spec.md','openspec/specs/import-export/spec.md'];
const own=p=>scope.some(s=>s.endsWith('/**')?p.startsWith(s.slice(0,-3)+'/'):p===s)||processPaths.includes(p)||p.startsWith('openspec/changes/add-rich-block-tables-stage-2/');
let unchanged=0;for(const e of json(`${base}/handoff/inherited-dirty-inventory.json`).entries){if(own(e.path))continue;if(existsSync(e.path)!==e.exists||e.exists&&hash(e.path)!==e.sha256)throw Error(`Unowned inherited drift: ${e.path}`);unchanged++;}
const walk=p=>existsSync(p)?readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[`${p}/${e.name}`]):[];
const files=scope.flatMap(p=>p.endsWith('/**')?walk(p.slice(0,-3)):[p]).filter(existsSync),fingerprints=Object.fromEntries(files.map(p=>[p,hash(p)]));
if(process.argv.includes('--freeze'))writeFileSync(`${base}/frozen-implementation.json`,JSON.stringify({fingerprints},null,2));
if(process.argv.includes('--check'))for(const[p,sha]of Object.entries(json(`${base}/frozen-implementation.json`).fingerprints))if(fingerprints[p]!==sha)throw Error(`Frozen implementation drift: ${p}`);
if(unchanged!==extension.remainingUnowned)throw Error('Inherited audit count changed');
console.log(JSON.stringify({result:'PASS',inheritedUnchanged:unchanged,existingScopeFiles:files.length,initialUnowned:extension.initialUnowned,approvedPromotions:extension.promotedInherited.length,preservedPromotedSnapshots:extension.promotedInherited.length}));
