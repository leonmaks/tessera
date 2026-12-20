import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const e='openspec/changes/rich-editor-section-01/evidence';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(hash(`${e}/post-r3-manifest.json`)!=='00cfe4d71e61ae68a2a9c80b3b16ca61de01e2ebfbb4b56498600bfdad5ef401')throw Error('Reviewer manifest changed');
const manifest=JSON.parse(readFileSync(`${e}/post-r3-manifest.json`,'utf8'));
for(const[p,item]of Object.entries(manifest))if(hash(p)!==item.sha256||hash(item.source)!==item.sha256)throw Error(`Reviewed input changed ${p}`);
const report={
 gateStatus:'PASS',changeName:'rich-editor-section-01',phase:'07',reviewerContext:'fresh-read-only',reviewSession:'/root/post_review_r3_fresh',
 reviewerModel:'GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)',implementationModel:'GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',
 preconditions:[
  'Reviewed AGENTS, roadmap, quality/model policy, frozen control, baseline, relevant editor requirements, proposal, design, tasks, TDD and BDD.',
  'Verified all 119 current snapshot/live fingerprints, 79 original POST snapshots, 97 POST R2 snapshots, 2 additional artifacts, 58 PRE snapshots and 5164 inherited fingerprints.',
  'Frozen base 7f9417daae5af705e33eb17386fe169251679c41 remains an ancestor of external HEAD 14bb4077f89d4c43be28e6ad2ed57914a8799fed.',
  'Pinned upstream be800f171172c259d4dd942346e4d247a0783738 and its tracked sources remain unchanged.',
  'Both previous failed reviews and regression-first repair evidence remain preserved.'
 ],
 reviewedArtifacts:Object.fromEntries(Object.entries(manifest).map(([p,item])=>[p,item.sha256])),
 postconditions:[
  'No unresolved implementation blocker found; both previous defects are repaired within approved scope.',
  'Shortcuts use the same current-row command, preserve selection and siblings, and consume invalid or readonly targets.',
  'Unwrap places the caret at the first actual retained body text, including leading empty rows and hard breaks.',
  'Worker authority, semantic saves, strict codec scope, identity and dependency boundaries remain intact.',
  'No production, tests, baseline or historical evidence was edited by this reviewer.'
 ],
 verification:[
  {command:'pnpm verify',status:'PASS',qualification:'Exclusive final run: 183 files, 753 tests; reviewed actual log.'},
  {command:'pnpm test:bdd --tags @rich-editor-section-01',status:'PASS',qualification:'57 scenarios, 361 steps.'},
  {command:'pnpm test:e2e sections + article + unchanged menu',status:'PASS',qualification:'72 cases.'},
  {command:'pnpm test:desktop isolated restart and actual shortcuts',status:'PASS',qualification:'1 actual Electron case after rebuild.'},
  {command:'pnpm test:parity',status:'PASS',qualification:'23 files, 43 tests; native adapter/provenance inspected.'},
  {command:'pnpm typecheck',status:'PASS'},
  {command:'pnpm check:phase-gate',status:'PASS',qualification:'Independently executed safe audit; not the POST transition.'},
  {command:'pnpm exec openspec validate rich-editor-section-01 --strict',status:'PASS',qualification:'Independently executed.'}
 ],
 parity:'PASS',openSpecVerify:'PASS',machineGate:'PASS',archiveAllowed:true,
 qualifications:{
  openSpecVerify:'Implementation completeness/correctness/coherence only. Procedural tasks5.2 and5.3 stay open until their actual actions succeed; full workflow not already finished.',
  scheduling:'Retained navigation-property timeout reasonably classified as scheduling contention: unchanged test/config/deadline, no assertion mismatch; unchanged full exclusive rerun passed. Preserve both logs and classification.',
  machineGate:'Independent safe audit only. Actual pnpm phase:post mandatory before enabling archive.',
  closeout:'Approved: persist review; actual machinePOST; mark5.2; verified synchronous spec merge; strict validation and machinePOST again; checked non-overwriting move to archive/2026-11-05-rich-editor-section-01; mark5.3; handoff lock bothflagsfalse. No next phase authorized.',
  sync:'Corrected helper independently executed with intercepted writes:14ADDED1MODIFIED;110unrelated requirements, Purpose and five existing menu scenarios preserved.',
  expectedSyncedMainSha256:'6d879ec608715466b269615de3c99dd6c20d162e13e00e8d4fe44215939aab63',
  relocation:'Exact leading old-root/new-root prefix map approved; preserve historical report/snapshot bytes, do not rewrite reports into new approvals.',
  archiveIntegrityHelperSha256:'3e7a52957ef3caf2647a0bcbe101e53eb30bb62ba2616d578cc2d2a40ec1d0b9',
  git:'Advisory commit guidance does not require an agent Git write.'
 },findings:[]
};
writeFileSync(`${e}/post-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.gateStatus,reviewSession:report.reviewSession,reviewedArtifacts:Object.keys(report.reviewedArtifacts).length}));
