import {readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
const base='openspec/changes/rich-editor-section-01/evidence';
const previous=`${base}/pre-implementation-gate-r2.json`;if(existsSync(previous))throw new Error('R2_HISTORY_EXISTS');copyFileSync(`${base}/pre-implementation-gate.json`,previous);
const manifest=JSON.parse(readFileSync(`${base}/pre-r3-manifest.json`,'utf8'));
// Faithful transcription of independent /root/pre_repair_r3's actual PASS, not self-approval.
const report={gateStatus:'PASS',changeName:'rich-editor-section-01',phase:'07',reviewerContext:'fresh-read-only',reviewSession:'/root/pre_repair_r3',reviewerModel:'GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)',implementationModel:'GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',preconditions:[
'Fresh read-only process-repair reviewer read operating contract, gates, model policy, phase07/14 exits, current control, planning, process repair and raw evidence; no edits.',
'Historical R2 PASS authorizes existing implementation. This approval covers bounded process repair and continuation of the identical scope, not POST or archive.',
'HEAD/frozen base 7f9417daae5af705e33eb17386fe169251679c41 and pinned upstream be800f171172c259d4dd942346e4d247a0783738 unchanged.',
'All33 manifest snapshot and live-source fingerprints verified twice; all5157+7 inherited fingerprints match. Git longpaths/NUL enumeration5288 changed paths, all scoped.',
'Proposal/design/delta unchanged; tasks/TDD correct pnpm forwarding and progress only; assertions, tolerances, seeds, fixtures and baselines not relaxed.',
'Default generated Vitest report moved intact into own evidence, no .vitest wildcard; original verify FAIL preserved; corrected explicit own per-case JSON still asserts exactly one selected passing case and zero failures.',
'Control change vs R2 planning is exact own archive date2026-11-05; no foreign wildcard.',
'Independent safe phase-gate audit and strict OpenSpec validation exit0 PASS.',
'Actual56BDD/352steps,23parity files/43tests,10focused files/71tests PASS reviewed; full verify/OpenSpec Verify/POST/archive still mandatory.',
'Production continuation requires machinePRE PASS; ARCHIVE_ALLOWED and NEXT_PHASE_ALLOWED remainfalse.'
],reviewedArtifacts:Object.fromEntries(Object.entries(manifest.snapshots).map(([path,value])=>[path,value.sha256])),findings:[]};
writeFileSync(`${base}/pre-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
